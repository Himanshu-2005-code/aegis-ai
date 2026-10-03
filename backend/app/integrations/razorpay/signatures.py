import hashlib
import hmac


def verify_payment_signature(*, key_secret: str, order_id: str, payment_id: str, signature: str) -> bool:
    """Verifies the signature Razorpay's checkout widget hands back to the
    browser after a successful payment (razorpay_order_id, razorpay_payment_id,
    razorpay_signature) - per Razorpay's documented scheme:
    HMAC-SHA256(order_id + "|" + payment_id, key_secret)."""
    expected = hmac.new(
        key_secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def verify_webhook_signature(*, webhook_secret: str, payload: bytes, signature: str) -> bool:
    """Verifies the `X-Razorpay-Signature` header on an inbound webhook
    call - HMAC-SHA256 of the raw request body, keyed by the webhook's own
    secret (set in the Razorpay dashboard, distinct from the API key
    secret)."""
    expected = hmac.new(webhook_secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)
