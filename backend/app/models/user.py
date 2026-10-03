from datetime import datetime

from sqlalchemy import BigInteger, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

# Superseded by the credit-based model (see services/credit_service.py):
# there is no free tier at all - every analysis run, rule-engine or AI,
# requires a positive credit balance, regardless of this value. `plan` is
# kept as a column (no migration to drop it yet) in case a future need
# for an account-type distinction (e.g. individual vs. team) shows up, but
# nothing currently reads it to decide what a user can do.
PLAN_FREE = "free"
PLAN_PAID = "paid"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    email: Mapped[str] = mapped_column(String(320), nullable=False, unique=True, index=True)
    # GitHub's numeric user id - the identity returned by "Sign in with
    # GitHub" OAuth, and how a login is matched back to an existing account.
    github_id: Mapped[int] = mapped_column(BigInteger, nullable=False, unique=True, index=True)
    avatar_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    plan: Mapped[str] = mapped_column(String(20), nullable=False, server_default=PLAN_FREE)
    # The actual gating mechanism: a user needs credits_balance > 0 (and
    # enough for the specific action's cost) before any analysis can run.
    # Always kept equal to the sum of this user's credit_transactions - never
    # written to directly outside credit_service, which updates both inside
    # one DB transaction so they can't drift apart.
    credits_balance: Mapped[int] = mapped_column(nullable=False, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    repositories = relationship("Repository", back_populates="owner_user")
    credit_transactions = relationship(
        "CreditTransaction", back_populates="user", order_by="CreditTransaction.created_at.desc()"
    )
    credit_orders = relationship(
        "CreditOrder", back_populates="user", order_by="CreditOrder.created_at.desc()"
    )
