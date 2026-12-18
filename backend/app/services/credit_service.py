from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.credit_transaction import (
    REASON_ANALYSIS_REFUND,
    REASON_ANALYSIS_RUN,
    REASON_PURCHASE,
    REASON_SIGNUP_GRANT,
    CreditTransaction,
)
from app.models.user import User
from app.services.errors import InsufficientCreditsError, UserNotFoundError

# Flat cost for now - every analysis run (rule engine + AI reviewer
# together, since they run as one unit per analysis_preparation_service)
# costs the same regardless of diff size or whether the AI reviewer is
# even configured. Revisit once real per-run LLM cost is actually metered;
# until then this is a deliberately simple placeholder, not a pricing
# decision to read too much into.
ANALYSIS_RUN_COST = 10


def get_balance(db: Session, user_id: int) -> int:
    user = db.get(User, user_id)
    if user is None:
        raise UserNotFoundError("User not found")
    return user.credits_balance


def list_transactions_for_user(db: Session, user_id: int, *, limit: int = 50) -> list[CreditTransaction]:
    statement = (
        select(CreditTransaction)
        .where(CreditTransaction.user_id == user_id)
        .order_by(CreditTransaction.created_at.desc(), CreditTransaction.id.desc())
        .limit(limit)
    )
    return list(db.scalars(statement).all())


def add_credits(db: Session, user_id: int, amount: int, reference: str | None = None) -> CreditTransaction:
    """Credits a purchase. `amount` must be positive - this is always an
    increase; see deduct_credits for spends."""
    if amount <= 0:
        raise ValueError("add_credits amount must be positive")
    return _record_transaction(db, user_id, amount, REASON_PURCHASE, reference)


def grant_signup_credits(db: Session, user_id: int, amount: int) -> CreditTransaction:
    """Gives a new account its one-time free credits. Logged with its own
    reason, not as a purchase, since no money changed hands."""
    if amount <= 0:
        raise ValueError("grant_signup_credits amount must be positive")
    return _record_transaction(db, user_id, amount, REASON_SIGNUP_GRANT, None)


def deduct_credits(db: Session, user_id: int, amount: int, reference: str | None = None) -> CreditTransaction:
    """Spends credits. `amount` must be positive - the ledger row itself
    stores it negative; callers never pass a negative number in."""
    if amount <= 0:
        raise ValueError("deduct_credits amount must be positive")
    return _record_transaction(db, user_id, -amount, REASON_ANALYSIS_RUN, reference)


def refund_credits(db: Session, user_id: int, amount: int, reference: str | None = None) -> CreditTransaction:
    """Reverses a charge for a run that was billed but never actually
    completed. Deliberately not add_credits/REASON_PURCHASE - no money
    changed hands, so tagging it a purchase would misrepresent the ledger."""
    if amount <= 0:
        raise ValueError("refund_credits amount must be positive")
    return _record_transaction(db, user_id, amount, REASON_ANALYSIS_REFUND, reference)


def _record_transaction(
    db: Session, user_id: int, signed_amount: int, reason: str, reference: str | None
) -> CreditTransaction:
    # SELECT ... FOR UPDATE: locks this user's row for the rest of the
    # transaction, so two concurrent spends (e.g. two analysis runs
    # triggered back-to-back) can't both read the same starting balance
    # and both succeed when only one actually had enough credit. Every
    # read-then-write of credits_balance in this service goes through
    # this one path for that reason - never read User.credits_balance and
    # write it back elsewhere.
    user = db.execute(select(User).where(User.id == user_id).with_for_update()).scalar_one_or_none()
    if user is None:
        raise UserNotFoundError("User not found")

    new_balance = user.credits_balance + signed_amount
    if new_balance < 0:
        raise InsufficientCreditsError(
            f"This action costs {-signed_amount} credits; balance is {user.credits_balance}"
        )

    user.credits_balance = new_balance
    transaction = CreditTransaction(
        user_id=user_id,
        amount=signed_amount,
        reason=reason,
        reference=reference,
        balance_after=new_balance,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction
