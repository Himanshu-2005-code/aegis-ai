from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

STATUS_CREATED = "created"
STATUS_PAID = "paid"


class CreditOrder(Base):
    """One row per Razorpay order created for a credit purchase. Created in
    "created" status when checkout is opened, and flipped to "paid" exactly
    once - by whichever of the post-checkout verify call or the Razorpay
    webhook gets there first - with credit_service.add_credits called in
    the same DB transaction as that flip. See billing_service.py, the only
    code that writes order.status or credits a purchase.
    """

    __tablename__ = "credit_orders"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    package_id: Mapped[str] = mapped_column(String(50), nullable=False)
    credits: Mapped[int] = mapped_column(Integer, nullable=False)
    amount_paise: Mapped[int] = mapped_column(Integer, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, server_default="INR")
    # Razorpay's own order id - how a verify call or webhook event is
    # matched back to this row. Unique because one Razorpay order is
    # always created for exactly one of our orders.
    razorpay_order_id: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default=STATUS_CREATED)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="credit_orders")
