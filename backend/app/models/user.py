from datetime import datetime

from sqlalchemy import BigInteger, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

# Free accounts get the deterministic rule engine only; the AI reviewer is
# gated behind "paid" (see services/plan_service.py once billing is wired
# up). This is the only two values that currently exist - no annual/team
# tiers yet.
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
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    repositories = relationship("Repository", back_populates="owner_user")
