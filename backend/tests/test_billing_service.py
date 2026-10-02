import hashlib
import hmac
import json

import pytest

from app.models.credit_order import STATUS_CREATED, STATUS_PAID
from app.models.user import User
from app.services import billing_service
from app.services.billing_service import (
    create_order,
    handle_webhook,
    list_packages,
    verify_and_credit_payment,
)
from app.services.credit_service import get_balance
from app.services.errors import (
    OrderNotFoundError,
    PackageNotFoundError,
    PaymentGatewayError,
    PaymentVerificationError,
    RazorpayNotConfiguredError,
    WebhookSignatureError,
)


def _make_user(db_session, **overrides) -> User:
    defaults = {"username": "octocat", "email": "octocat@example.com", "github_id": 583231}
    defaults.update(overrides)
    user = User(**defaults)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _configure_razorpay(monkeypatch, *, key_id="test_key", key_secret="test_secret", webhook_secret="test_webhook"):
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_ID", key_id)
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_SECRET", key_secret)
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_WEBHOOK_SECRET", webhook_secret)


def _fake_razorpay_order(monkeypatch, order_id="order_abc123"):
    monkeypatch.setattr(
        billing_service, "razorpay_create_order", lambda *args, **kwargs: {"id": order_id, "status": "created"}
    )
    return order_id


def test_list_packages_returns_every_configured_package_with_its_id():
    packages = list_packages()

    ids = {package["id"] for package in packages}
    assert ids == set(billing_service.CREDIT_PACKAGES.keys())
    assert all("credits" in package and "amount_paise" in package for package in packages)


def test_create_order_rejects_an_unknown_package(db_session, monkeypatch):
    _configure_razorpay(monkeypatch)
    user = _make_user(db_session)

    with pytest.raises(PackageNotFoundError):
        create_order(db_session, user.id, "not-a-real-package")


def test_create_order_requires_razorpay_to_be_configured(db_session, monkeypatch):
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(billing_service.settings, "RAZORPAY_KEY_SECRET", "")
    user = _make_user(db_session)

    with pytest.raises(RazorpayNotConfiguredError):
        create_order(db_session, user.id, "starter")


def test_create_order_persists_a_created_order(db_session, monkeypatch):
    _configure_razorpay(monkeypatch)
    order_id = _fake_razorpay_order(monkeypatch)
    user = _make_user(db_session)

    order = create_order(db_session, user.id, "starter")

    assert order.user_id == user.id
    assert order.package_id == "starter"
    assert order.razorpay_order_id == order_id
    assert order.status == STATUS_CREATED
    assert order.credits == billing_service.CREDIT_PACKAGES["starter"]["credits"]


def test_create_order_surfaces_a_real_error_when_razorpay_is_unreachable(db_session, monkeypatch):
    _configure_razorpay(monkeypatch)
    user = _make_user(db_session)

    def fake_create_order(*args, **kwargs):
        raise billing_service.RazorpayError("network error")

    monkeypatch.setattr(billing_service, "razorpay_create_order", fake_create_order)

    with pytest.raises(PaymentGatewayError):
        create_order(db_session, user.id, "starter")


def _signature_for(order_id: str, payment_id: str, key_secret: str) -> str:
    return hmac.new(key_secret.encode(), f"{order_id}|{payment_id}".encode(), hashlib.sha256).hexdigest()


def test_verify_and_credit_payment_credits_the_user_on_a_valid_signature(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret")
    order_id = _fake_razorpay_order(monkeypatch)
    user = _make_user(db_session)
    order = create_order(db_session, user.id, "starter")
    signature = _signature_for(order_id, "pay_1", "test_secret")

    result = verify_and_credit_payment(
        db_session, user.id, razorpay_order_id=order_id, razorpay_payment_id="pay_1", razorpay_signature=signature
    )

    assert result.status == STATUS_PAID
    assert result.razorpay_payment_id == "pay_1"
    assert get_balance(db_session, user.id) == order.credits


def test_verify_and_credit_payment_rejects_a_bad_signature(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret")
    order_id = _fake_razorpay_order(monkeypatch)
    user = _make_user(db_session)
    create_order(db_session, user.id, "starter")

    with pytest.raises(PaymentVerificationError):
        verify_and_credit_payment(
            db_session, user.id, razorpay_order_id=order_id, razorpay_payment_id="pay_1", razorpay_signature="bogus"
        )

    assert get_balance(db_session, user.id) == 0


def test_verify_and_credit_payment_404s_for_an_unknown_order(db_session, monkeypatch):
    _configure_razorpay(monkeypatch)
    user = _make_user(db_session)

    with pytest.raises(OrderNotFoundError):
        verify_and_credit_payment(
            db_session, user.id, razorpay_order_id="order_nope", razorpay_payment_id="pay_1", razorpay_signature="x"
        )


def test_verify_and_credit_payment_404s_for_someone_elses_order(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret")
    order_id = _fake_razorpay_order(monkeypatch)
    owner = _make_user(db_session, username="owner", email="owner@example.com", github_id=1)
    intruder = _make_user(db_session, username="intruder", email="intruder@example.com", github_id=2)
    create_order(db_session, owner.id, "starter")
    signature = _signature_for(order_id, "pay_1", "test_secret")

    with pytest.raises(OrderNotFoundError):
        verify_and_credit_payment(
            db_session,
            intruder.id,
            razorpay_order_id=order_id,
            razorpay_payment_id="pay_1",
            razorpay_signature=signature,
        )


def test_verify_and_credit_payment_is_idempotent_once_already_paid(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret")
    order_id = _fake_razorpay_order(monkeypatch)
    user = _make_user(db_session)
    order = create_order(db_session, user.id, "starter")
    signature = _signature_for(order_id, "pay_1", "test_secret")
    verify_and_credit_payment(
        db_session, user.id, razorpay_order_id=order_id, razorpay_payment_id="pay_1", razorpay_signature=signature
    )

    # Second call (e.g. the webhook already handled it, or the browser retried)
    # must not credit the user a second time.
    result = verify_and_credit_payment(
        db_session, user.id, razorpay_order_id=order_id, razorpay_payment_id="pay_1", razorpay_signature=signature
    )

    assert result.status == STATUS_PAID
    assert get_balance(db_session, user.id) == order.credits


def _webhook_payload(order_id: str, payment_id: str) -> bytes:
    return json.dumps(
        {"event": "payment.captured", "payload": {"payment": {"entity": {"order_id": order_id, "id": payment_id}}}}
    ).encode()


def test_handle_webhook_credits_the_user_on_a_valid_signature(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, webhook_secret="whsec")
    order_id = _fake_razorpay_order(monkeypatch)
    user = _make_user(db_session)
    order = create_order(db_session, user.id, "starter")
    payload = _webhook_payload(order_id, "pay_1")
    signature = hmac.new(b"whsec", payload, hashlib.sha256).hexdigest()

    handle_webhook(db_session, payload=payload, signature=signature)

    assert get_balance(db_session, user.id) == order.credits


def test_handle_webhook_rejects_a_bad_signature(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, webhook_secret="whsec")

    with pytest.raises(WebhookSignatureError):
        handle_webhook(db_session, payload=b"{}", signature="bogus")


def test_handle_webhook_ignores_events_it_does_not_act_on(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, webhook_secret="whsec")
    payload = json.dumps({"event": "order.paid"}).encode()
    signature = hmac.new(b"whsec", payload, hashlib.sha256).hexdigest()

    # Should not raise, and should not touch any order/balance.
    handle_webhook(db_session, payload=payload, signature=signature)


def test_handle_webhook_is_idempotent_alongside_a_browser_side_verify(db_session, monkeypatch):
    _configure_razorpay(monkeypatch, key_secret="test_secret", webhook_secret="whsec")
    order_id = _fake_razorpay_order(monkeypatch)
    user = _make_user(db_session)
    order = create_order(db_session, user.id, "starter")
    signature = _signature_for(order_id, "pay_1", "test_secret")
    verify_and_credit_payment(
        db_session, user.id, razorpay_order_id=order_id, razorpay_payment_id="pay_1", razorpay_signature=signature
    )

    payload = _webhook_payload(order_id, "pay_1")
    webhook_signature = hmac.new(b"whsec", payload, hashlib.sha256).hexdigest()
    handle_webhook(db_session, payload=payload, signature=webhook_signature)

    assert get_balance(db_session, user.id) == order.credits
