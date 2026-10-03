import hashlib
import hmac
import json

from app.services import billing_service
from tests.factories import create_authenticated_user


def _configure_razorpay(monkeypatch, *, key_id="test_key", key_secret="test_secret", webhook_secret="test_webhook"):
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_ID", key_id)
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_SECRET", key_secret)
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_WEBHOOK_SECRET", webhook_secret)


def _fake_razorpay_order(monkeypatch, order_id="order_abc123"):
    monkeypatch.setattr(
        billing_service, "razorpay_create_order", lambda *args, **kwargs: {"id": order_id, "status": "created"}
    )
    return order_id


def test_list_packages_endpoint_is_public(client):
    response = client.get("/api/v1/billing/packages")

    assert response.status_code == 200
    ids = {package["id"] for package in response.json()}
    assert ids == set(billing_service.CREDIT_PACKAGES.keys())


def test_create_order_endpoint_requires_login(client):
    response = client.post("/api/v1/billing/orders", json={"package_id": "starter"})

    assert response.status_code == 401


def test_create_order_endpoint_503s_when_razorpay_is_not_configured(client, db_session, monkeypatch):
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_SECRET", "")
    create_authenticated_user(db_session, client, credits_balance=0)

    response = client.post("/api/v1/billing/orders", json={"package_id": "starter"})

    assert response.status_code == 503


def test_create_order_endpoint_returns_a_real_order_and_the_public_key(client, db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_id="rzp_test_123")
    order_id = _fake_razorpay_order(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=0)

    response = client.post("/api/v1/billing/orders", json={"package_id": "starter"})

    assert response.status_code == 201
    data = response.json()
    assert data["razorpay_order_id"] == order_id
    assert data["razorpay_key_id"] == "rzp_test_123"
    assert data["status"] == "created"
    assert "razorpay_key_id" in data and "key_secret" not in json.dumps(data)


def test_create_order_endpoint_404s_for_an_unknown_package(client, db_session, monkeypatch):
    _configure_razorpay(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=0)

    response = client.post("/api/v1/billing/orders", json={"package_id": "not-a-real-package"})

    assert response.status_code == 404


def test_verify_endpoint_credits_the_user_and_requires_login(client, db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret")
    order_id = _fake_razorpay_order(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=0)
    created = client.post("/api/v1/billing/orders", json={"package_id": "starter"}).json()
    signature = hmac.new(b"test_secret", f"{order_id}|pay_1".encode(), hashlib.sha256).hexdigest()

    response = client.post(
        "/api/v1/billing/verify",
        json={"razorpay_order_id": order_id, "razorpay_payment_id": "pay_1", "razorpay_signature": signature},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "paid"

    me = client.get("/api/v1/auth/me").json()
    assert me["credits_balance"] == created["credits"]


def test_verify_endpoint_400s_for_a_bad_signature(client, db_session, monkeypatch):
    _configure_razorpay(monkeypatch)
    order_id = _fake_razorpay_order(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=0)
    client.post("/api/v1/billing/orders", json={"package_id": "starter"})

    response = client.post(
        "/api/v1/billing/verify",
        json={"razorpay_order_id": order_id, "razorpay_payment_id": "pay_1", "razorpay_signature": "bogus"},
    )

    assert response.status_code == 400


def test_webhook_endpoint_credits_the_user_without_any_session(client, db_session, monkeypatch):
    _configure_razorpay(monkeypatch, webhook_secret="whsec")
    order_id = _fake_razorpay_order(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=0)
    client.post("/api/v1/billing/orders", json={"package_id": "starter"})
    client.cookies.clear()  # the webhook is server-to-server, never carries our session cookie

    payload = json.dumps(
        {"event": "payment.captured", "payload": {"payment": {"entity": {"order_id": order_id, "id": "pay_1"}}}}
    )
    signature = hmac.new(b"whsec", payload.encode(), hashlib.sha256).hexdigest()

    response = client.post(
        "/api/v1/billing/webhook",
        content=payload,
        headers={"X-Razorpay-Signature": signature, "Content-Type": "application/json"},
    )

    assert response.status_code == 200


def test_webhook_endpoint_400s_for_a_bad_signature(client, monkeypatch):
    _configure_razorpay(monkeypatch, webhook_secret="whsec")

    response = client.post(
        "/api/v1/billing/webhook", content="{}", headers={"X-Razorpay-Signature": "bogus"}
    )

    assert response.status_code == 400


def test_list_transactions_endpoint_requires_login(client):
    response = client.get("/api/v1/billing/transactions")

    assert response.status_code == 401


def test_list_transactions_endpoint_returns_only_the_logged_in_users_history(client, db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret")
    order_id = _fake_razorpay_order(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=0)
    created = client.post("/api/v1/billing/orders", json={"package_id": "starter"}).json()
    signature = hmac.new(b"test_secret", f"{order_id}|pay_1".encode(), hashlib.sha256).hexdigest()
    client.post(
        "/api/v1/billing/verify",
        json={"razorpay_order_id": order_id, "razorpay_payment_id": "pay_1", "razorpay_signature": signature},
    )

    response = client.get("/api/v1/billing/transactions")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["amount"] == created["credits"]
    assert data[0]["reason"] == "purchase"
    assert data[0]["reference"] == "razorpay:pay_1"
