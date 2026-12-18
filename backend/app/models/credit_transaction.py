from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

# What changed the balance. "purchase" is a real payment landing (credits
# added); "analysis_run" is an analysis run spending credits; "analysis_refund"
# reverses a charge for a run that was billed but never actually completed
# (kept distinct from "purchase" since no money changed hands). Kept as a
# plain string, matching this codebase's existing convention for
# status/severity fields (see Finding, AnalysisRun) rather than a DB enum.
REASON_PURCHASE = "purchase"
REASON_ANALYSIS_RUN = "analysis_run"
REASON_ANALYSIS_REFUND = "analysis_refund"
# Free credits granted once when an account is created (SIGNUP_FREE_CREDITS).
REASON_SIGNUP_GRANT = "signup_grant"


class CreditTransaction(Base):
    """An append-only ledger entry: every credit purchase or spend is one
    row here, never updated or deleted afterward. `balance_after` is a
    snapshot of the user's resulting balance at the moment of this
    transaction, so the ledger is self-verifying - summing every amount
    for a user should always equal their latest balance_after, which
    should always equal User.credits_balance. See credit_service.py,
    which is the only code that writes to this table or to
    User.credits_balance, and always writes both in the same DB
    transaction so they can never drift apart.

    Simplification worth revisiting before a real launch: this FK
    cascades on user deletion, which would destroy payment history along
    with the account. A real billing system usually needs to retain
    financial records regardless of account deletion (accounting/legal
    reasons) - there's no user-deletion endpoint yet, so this hasn't
    mattered in practice, but it would need to change before one exists.
    """

    __tablename__ = "credit_transactions"
    __table_args__ = (
        Index("ix_credit_transactions_user_created", "user_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    # Positive for a purchase/credit, negative for a spend/debit. Never 0 -
    # a transaction that changed nothing isn't a real event worth logging.
    amount: Mapped[int] = mapped_column(nullable=False)
    reason: Mapped[str] = mapped_column(String(50), nullable=False)
    # Free-form audit trail: a Razorpay payment id for a purchase, or the
    # analysis_run id (as a string) for a spend. Nullable because not every
    # future reason will necessarily have one.
    reference: Mapped[str | None] = mapped_column(String(255), nullable=True)
    balance_after: Mapped[int] = mapped_column(nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    user = relationship("User", back_populates="credit_transactions")
