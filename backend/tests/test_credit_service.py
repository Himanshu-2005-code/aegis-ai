import pytest
from sqlalchemy import select

from app.models.credit_transaction import (
    REASON_ANALYSIS_REFUND,
    REASON_ANALYSIS_RUN,
    REASON_PURCHASE,
    CreditTransaction,
)
from app.models.user import User
from app.services.credit_service import (
    add_credits,
    deduct_credits,
    get_balance,
    list_transactions_for_user,
    refund_credits,
)
from app.services.errors import InsufficientCreditsError, UserNotFoundError


def _make_user(db_session, **overrides) -> User:
    defaults = {
        "username": "octocat",
        "email": "octocat@example.com",
        "github_id": 583231,
    }
    defaults.update(overrides)
    user = User(**defaults)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_new_user_has_a_zero_balance(db_session):
    user = _make_user(db_session)

    assert get_balance(db_session, user.id) == 0


def test_get_balance_raises_for_an_unknown_user(db_session):
    with pytest.raises(UserNotFoundError):
        get_balance(db_session, 999999)


def test_add_credits_increases_balance_and_records_a_transaction(db_session):
    user = _make_user(db_session)

    transaction = add_credits(db_session, user.id, 100, reference="razorpay_pay_abc123")

    assert transaction.amount == 100
    assert transaction.reason == REASON_PURCHASE
    assert transaction.reference == "razorpay_pay_abc123"
    assert transaction.balance_after == 100
    assert get_balance(db_session, user.id) == 100


def test_add_credits_rejects_non_positive_amounts(db_session):
    user = _make_user(db_session)

    with pytest.raises(ValueError):
        add_credits(db_session, user.id, 0)
    with pytest.raises(ValueError):
        add_credits(db_session, user.id, -5)


def test_deduct_credits_decreases_balance_when_sufficient(db_session):
    user = _make_user(db_session)
    add_credits(db_session, user.id, 50)

    transaction = deduct_credits(db_session, user.id, 10, reference="analysis_run:42")

    assert transaction.amount == -10
    assert transaction.reason == REASON_ANALYSIS_RUN
    assert transaction.reference == "analysis_run:42"
    assert transaction.balance_after == 40
    assert get_balance(db_session, user.id) == 40


def test_deduct_credits_raises_and_leaves_balance_unchanged_when_insufficient(db_session):
    user = _make_user(db_session)
    add_credits(db_session, user.id, 5)

    with pytest.raises(InsufficientCreditsError):
        deduct_credits(db_session, user.id, 10)

    # No fake partial success: a rejected spend must not have touched the
    # balance at all.
    assert get_balance(db_session, user.id) == 5


def test_deduct_credits_rejects_non_positive_amounts(db_session):
    user = _make_user(db_session)

    with pytest.raises(ValueError):
        deduct_credits(db_session, user.id, 0)
    with pytest.raises(ValueError):
        deduct_credits(db_session, user.id, -5)


def test_deduct_credits_raises_for_an_unknown_user(db_session):
    with pytest.raises(UserNotFoundError):
        deduct_credits(db_session, 999999, 10)


def test_refund_credits_increases_balance_and_records_a_distinct_reason(db_session):
    user = _make_user(db_session)
    add_credits(db_session, user.id, 50)
    deduct_credits(db_session, user.id, 10, reference="pull_request:42")

    transaction = refund_credits(db_session, user.id, 10, reference="pull_request:42")

    assert transaction.amount == 10
    assert transaction.reason == REASON_ANALYSIS_REFUND
    assert transaction.reason != REASON_PURCHASE
    assert transaction.reference == "pull_request:42"
    assert get_balance(db_session, user.id) == 50


def test_refund_credits_rejects_non_positive_amounts(db_session):
    user = _make_user(db_session)

    with pytest.raises(ValueError):
        refund_credits(db_session, user.id, 0)
    with pytest.raises(ValueError):
        refund_credits(db_session, user.id, -5)


def test_refund_credits_raises_for_an_unknown_user(db_session):
    with pytest.raises(UserNotFoundError):
        refund_credits(db_session, 999999, 10)


def test_ledger_stays_internally_consistent_across_a_sequence_of_transactions(db_session):
    user = _make_user(db_session)

    add_credits(db_session, user.id, 100)
    deduct_credits(db_session, user.id, 30)
    add_credits(db_session, user.id, 20)
    deduct_credits(db_session, user.id, 10)

    transactions = db_session.scalars(
        select(CreditTransaction).where(CreditTransaction.user_id == user.id).order_by(CreditTransaction.id)
    ).all()

    assert [t.amount for t in transactions] == [100, -30, 20, -10]
    assert sum(t.amount for t in transactions) == get_balance(db_session, user.id) == 80
    assert transactions[-1].balance_after == get_balance(db_session, user.id)


def test_list_transactions_for_user_orders_newest_first(db_session):
    user = _make_user(db_session)
    add_credits(db_session, user.id, 100)
    deduct_credits(db_session, user.id, 30)

    transactions = list_transactions_for_user(db_session, user.id)

    assert [t.amount for t in transactions] == [-30, 100]


def test_list_transactions_for_user_only_returns_that_users_rows(db_session):
    user = _make_user(db_session)
    other = _make_user(db_session, username="other", email="other@example.com", github_id=2)
    add_credits(db_session, user.id, 100)
    add_credits(db_session, other.id, 50)

    transactions = list_transactions_for_user(db_session, user.id)

    assert len(transactions) == 1
    assert transactions[0].user_id == user.id


def test_list_transactions_for_user_respects_the_limit(db_session):
    user = _make_user(db_session)
    for _ in range(5):
        add_credits(db_session, user.id, 1)

    transactions = list_transactions_for_user(db_session, user.id, limit=2)

    assert len(transactions) == 2


def test_list_transactions_for_user_is_empty_for_a_user_with_no_transactions(db_session):
    user = _make_user(db_session)

    assert list_transactions_for_user(db_session, user.id) == []
