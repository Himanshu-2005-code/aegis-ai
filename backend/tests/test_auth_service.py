from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.core.config import settings
from app.models.credit_transaction import REASON_SIGNUP_GRANT, CreditTransaction
from app.models.user import User
from app.services.auth_service import (
    JWT_ALGORITHM,
    create_session_token,
    decode_session_token,
    find_or_create_user,
)
from app.services.errors import InvalidSessionError


def test_create_and_decode_session_token_round_trips(db_session):
    token = create_session_token(42)

    assert decode_session_token(token) == 42


def test_decode_session_token_rejects_a_token_signed_with_a_different_key():
    other_key_token = jwt.encode(
        {"sub": "42", "exp": datetime.now(timezone.utc) + timedelta(days=1)},
        "a-completely-different-key",
        algorithm=JWT_ALGORITHM,
    )

    with pytest.raises(InvalidSessionError):
        decode_session_token(other_key_token)


def test_decode_session_token_rejects_an_expired_token():
    expired_token = jwt.encode(
        {"sub": "42", "exp": datetime.now(timezone.utc) - timedelta(days=1)},
        settings.SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )

    with pytest.raises(InvalidSessionError):
        decode_session_token(expired_token)


def test_decode_session_token_rejects_garbage():
    with pytest.raises(InvalidSessionError):
        decode_session_token("not-a-real-token")


def test_decode_session_token_rejects_a_token_missing_a_subject():
    no_sub_token = jwt.encode(
        {"exp": datetime.now(timezone.utc) + timedelta(days=1)},
        settings.SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )

    with pytest.raises(InvalidSessionError):
        decode_session_token(no_sub_token)


def test_find_or_create_user_creates_a_new_user_with_a_zero_balance(db_session):
    user = find_or_create_user(
        db_session,
        github_id=583231,
        username="octocat",
        email="octocat@example.com",
        avatar_url="https://example.test/avatar.png",
    )

    assert user.github_id == 583231
    assert user.username == "octocat"
    assert user.email == "octocat@example.com"
    assert user.credits_balance == 0


def test_find_or_create_user_grants_signup_credits_once_when_configured(db_session, monkeypatch):
    monkeypatch.setattr(settings, "SIGNUP_FREE_CREDITS", 30)

    user = find_or_create_user(
        db_session, github_id=583231, username="octocat", email="octocat@example.com", avatar_url=None
    )
    again = find_or_create_user(
        db_session, github_id=583231, username="octocat", email="octocat@example.com", avatar_url=None
    )

    assert user.credits_balance == 30
    assert again.credits_balance == 30
    grants = db_session.query(CreditTransaction).filter_by(user_id=user.id).all()
    assert [(t.amount, t.reason, t.balance_after) for t in grants] == [(30, REASON_SIGNUP_GRANT, 30)]


def test_find_or_create_user_falls_back_to_a_noreply_email_when_github_has_none(db_session):
    user = find_or_create_user(
        db_session, github_id=583231, username="octocat", email=None, avatar_url=None
    )

    assert user.email == "583231+octocat@users.noreply.github.com"


def test_find_or_create_user_returns_the_existing_user_on_a_second_login(db_session):
    first = find_or_create_user(
        db_session, github_id=583231, username="octocat", email="octocat@example.com", avatar_url=None
    )

    second = find_or_create_user(
        db_session, github_id=583231, username="octocat", email="octocat@example.com", avatar_url=None
    )

    assert second.id == first.id
    assert db_session.query(User).count() == 1


def test_find_or_create_user_updates_a_changed_username_and_avatar_on_login(db_session):
    first = find_or_create_user(
        db_session, github_id=583231, username="octocat", email="octocat@example.com", avatar_url="old.png"
    )

    updated = find_or_create_user(
        db_session, github_id=583231, username="octocat-renamed", email="octocat@example.com", avatar_url="new.png"
    )

    assert updated.id == first.id
    assert updated.username == "octocat-renamed"
    assert updated.avatar_url == "new.png"
