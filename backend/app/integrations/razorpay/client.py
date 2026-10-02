import httpx

RAZORPAY_API_BASE = "https://api.razorpay.com/v1"


class RazorpayError(Exception):
    """Raised when Razorpay's API can't be reached or returns an error."""


def create_order(key_id: str, key_secret: str, *, amount_paise: int, currency: str, receipt: str, notes: dict) -> dict:
    """Creates a Razorpay order and returns its raw JSON response (notably
    `id`, the order id the frontend's checkout widget and our later verify
    call both key off of)."""
    try:
        response = httpx.post(
            f"{RAZORPAY_API_BASE}/orders",
            auth=(key_id, key_secret),
            json={"amount": amount_paise, "currency": currency, "receipt": receipt, "notes": notes},
            timeout=10.0,
        )
        response.raise_for_status()
        return response.json()
    except httpx.HTTPError as exc:
        raise RazorpayError("Unable to reach Razorpay to create an order") from exc
