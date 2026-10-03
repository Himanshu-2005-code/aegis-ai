import httpx
import pytest

from app.integrations.razorpay import client
from app.integrations.razorpay.client import RazorpayError, create_order
from app.integrations.razorpay.signatures import verify_payment_signature, verify_webhook_signature


def _response(status_code: int, json_body=None, method: str = "POST", url: str = "https://api.razorpay.com/v1/orders") -> httpx.Response:
    # Manually-built httpx.Response has no `.request` attached, which
    # raise_for_status() needs - see the same helper in test_github_oauth.py.
    response = httpx.Response(status_code, json=json_body)
    response.request = httpx.Request(method, url)
    return response


def test_create_order_returns_the_raw_response(monkeypatch):
    captured = {}

    def fake_post(url, auth=None, json=None, timeout=None):
        captured["url"] = url
        captured["auth"] = auth
        captured["json"] = json
        return _response(200, {"id": "order_abc123", "amount": 50000, "currency": "INR", "status": "created"})

    monkeypatch.setattr(httpx, "post", fake_post)

    result = create_order(
        "key_id", "key_secret", amount_paise=50000, currency="INR", receipt="receipt-1", notes={"user_id": "1"}
    )

    assert result["id"] == "order_abc123"
    assert captured["url"] == client.RAZORPAY_API_BASE + "/orders"
    assert captured["auth"] == ("key_id", "key_secret")
    assert captured["json"] == {
        "amount": 50000,
        "currency": "INR",
        "receipt": "receipt-1",
        "notes": {"user_id": "1"},
    }


def test_create_order_raises_on_network_failure(monkeypatch):
    def fake_post(url, auth=None, json=None, timeout=None):
        raise httpx.ConnectError("no route to host")

    monkeypatch.setattr(httpx, "post", fake_post)

    with pytest.raises(RazorpayError):
        create_order("key_id", "key_secret", amount_paise=1000, currency="INR", receipt="r", notes={})


def test_create_order_raises_on_a_non_2xx_response(monkeypatch):
    def fake_post(url, auth=None, json=None, timeout=None):
        return _response(400, {"error": {"description": "bad request"}})

    monkeypatch.setattr(httpx, "post", fake_post)

    with pytest.raises(RazorpayError):
        create_order("key_id", "key_secret", amount_paise=1000, currency="INR", receipt="r", notes={})


def test_verify_payment_signature_accepts_a_correctly_signed_pair():
    # Precomputed: HMAC-SHA256("order_1|pay_1", "secret").hexdigest()
    import hashlib
    import hmac

    signature = hmac.new(b"secret", b"order_1|pay_1", hashlib.sha256).hexdigest()

    assert verify_payment_signature(
        key_secret="secret", order_id="order_1", payment_id="pay_1", signature=signature
    )


def test_verify_payment_signature_rejects_a_tampered_signature():
    assert not verify_payment_signature(
        key_secret="secret", order_id="order_1", payment_id="pay_1", signature="not-the-real-signature"
    )


def test_verify_webhook_signature_accepts_a_correctly_signed_payload():
    import hashlib
    import hmac

    payload = b'{"event": "payment.captured"}'
    signature = hmac.new(b"webhook_secret", payload, hashlib.sha256).hexdigest()

    assert verify_webhook_signature(webhook_secret="webhook_secret", payload=payload, signature=signature)


def test_verify_webhook_signature_rejects_a_tampered_payload():
    payload = b'{"event": "payment.captured"}'
    tampered_payload = b'{"event": "payment.captured", "extra": "field"}'
    import hashlib
    import hmac

    signature = hmac.new(b"webhook_secret", payload, hashlib.sha256).hexdigest()

    assert not verify_webhook_signature(
        webhook_secret="webhook_secret", payload=tampered_payload, signature=signature
    )
