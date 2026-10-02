import json
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.integrations.razorpay.client import RazorpayError, create_order as razorpay_create_order
from app.integrations.razorpay.signatures import verify_payment_signature, verify_webhook_signature
from app.models.credit_order import STATUS_CREATED, STATUS_PAID, CreditOrder
from app.services.credit_service import add_credits
from app.services.errors import (
    OrderNotFoundError,
    PackageNotFoundError,
    PaymentGatewayError,
    PaymentVerificationError,
    RazorpayNotConfiguredError,
    WebhookSignatureError,
)

# Placeholder packages, not a final pricing decision - modeled on the
# credit-package mechanic (buy a bundle, spend credits per use) rather
# than a flat subscription. ANALYSIS_RUN_COST (credit_service.py) is 10,
# so "starter" currently buys 50 analysis runs for INR 500.
CREDIT_PACKAGES = {
    "starter": {"label": "Starter", "credits": 500, "amount_paise": 50_000},
    "growth": {"label": "Growth", "credits": 2_500, "amount_paise": 200_000},
    "scale": {"label": "Scale", "credits": 15_000, "amount_paise": 1_000_000},
}


def list_packages() -> list[dict]:
    return [{"id": package_id, **package} for package_id, package in CREDIT_PACKAGES.items()]


def create_order(db: Session, user_id: int, package_id: str) -> CreditOrder:
    package = CREDIT_PACKAGES.get(package_id)
    if package is None:
        raise PackageNotFoundError(f"Unknown credit package '{package_id}'")

    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise RazorpayNotConfiguredError("Razorpay is not configured on this server")

    receipt = f"user:{user_id}:{package_id}:{uuid4().hex[:12]}"
    try:
        raw_order = razorpay_create_order(
            settings.RAZORPAY_KEY_ID,
            settings.RAZORPAY_KEY_SECRET,
            amount_paise=package["amount_paise"],
            currency="INR",
            receipt=receipt,
            notes={"user_id": str(user_id), "package_id": package_id},
        )
    except RazorpayError as exc:
        raise PaymentGatewayError(str(exc)) from exc

    razorpay_order_id = raw_order.get("id")
    if not razorpay_order_id:
        raise PaymentGatewayError("Razorpay's order response did not include an order id")

    order = CreditOrder(
        user_id=user_id,
        package_id=package_id,
        credits=package["credits"],
        amount_paise=package["amount_paise"],
        currency="INR",
        razorpay_order_id=razorpay_order_id,
        status=STATUS_CREATED,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


def verify_and_credit_payment(
    db: Session,
    user_id: int,
    *,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
) -> CreditOrder:
    """Confirms a just-completed checkout and credits the order's packaged
    amount - idempotent, since the webhook (handle_webhook below) may have
    already done this for the same order by the time this call lands."""
    order = _lock_order_by_razorpay_id(db, razorpay_order_id)
    if order is None or order.user_id != user_id:
        # Same 404 whether the order doesn't exist or belongs to someone
        # else - never confirm another user's order exists.
        raise OrderNotFoundError("Order not found")

    if order.status == STATUS_PAID:
        return order

    if not verify_payment_signature(
        key_secret=settings.RAZORPAY_KEY_SECRET,
        order_id=razorpay_order_id,
        payment_id=razorpay_payment_id,
        signature=razorpay_signature,
    ):
        raise PaymentVerificationError("Razorpay payment signature did not verify")

    return _mark_paid_and_credit(db, order, razorpay_payment_id)


def handle_webhook(db: Session, *, payload: bytes, signature: str) -> None:
    """Server-to-server confirmation path - the source of truth for
    crediting a purchase, since the browser-side verify call above can be
    skipped entirely (closed tab, lost connection) even after a real
    payment succeeds."""
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        raise WebhookSignatureError("Razorpay webhook secret is not configured")
    if not verify_webhook_signature(
        webhook_secret=settings.RAZORPAY_WEBHOOK_SECRET, payload=payload, signature=signature
    ):
        raise WebhookSignatureError("Webhook signature did not verify")

    try:
        event = json.loads(payload)
        if event.get("event") != "payment.captured":
            return
        payment_entity = event["payload"]["payment"]["entity"]
        razorpay_order_id = payment_entity["order_id"]
        razorpay_payment_id = payment_entity["id"]
    except (json.JSONDecodeError, KeyError, TypeError, AttributeError):
        return

    order = _lock_order_by_razorpay_id(db, razorpay_order_id)
    if order is None or order.status == STATUS_PAID:
        return

    _mark_paid_and_credit(db, order, razorpay_payment_id)


def _lock_order_by_razorpay_id(db: Session, razorpay_order_id: str) -> CreditOrder | None:
    return db.execute(
        select(CreditOrder).where(CreditOrder.razorpay_order_id == razorpay_order_id).with_for_update()
    ).scalar_one_or_none()


def _mark_paid_and_credit(db: Session, order: CreditOrder, razorpay_payment_id: str) -> CreditOrder:
    order.status = STATUS_PAID
    order.razorpay_payment_id = razorpay_payment_id
    order.paid_at = datetime.now(timezone.utc)
    db.flush()
    add_credits(db, order.user_id, order.credits, reference=f"razorpay:{razorpay_payment_id}")
    db.refresh(order)
    return order
