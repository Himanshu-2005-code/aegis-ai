from datetime import datetime, timedelta, timezone

import jwt
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.user import User
from app.services.credit_service import grant_signup_credits
from app.services.errors import InvalidSessionError

SESSION_COOKIE_NAME = "aegis_session"
JWT_ALGORITHM = "HS256"
SESSION_TTL = timedelta(days=30)


def create_session_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user_id), "iat": now, "exp": now + SESSION_TTL}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_session_token(token: str) -> int:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError as exc:
        raise InvalidSessionError("Invalid or expired session") from exc

    try:
        return int(payload["sub"])
    except (KeyError, TypeError, ValueError) as exc:
        raise InvalidSessionError("Session token is missing a valid subject") from exc


def find_or_create_user(
    db: Session,
    *,
    github_id: int,
    username: str,
    email: str | None,
    avatar_url: str | None,
) -> User:
    existing = db.scalar(select(User).where(User.github_id == github_id))
    if existing is not None:
        # GitHub usernames and avatars can change after the account was
        # first created here - keep them current on every login rather
        # than only ever reflecting whatever was true the first time.
        if existing.username != username or existing.avatar_url != avatar_url:
            existing.username = username
            existing.avatar_url = avatar_url
            db.commit()
            db.refresh(existing)
        return existing

    # GitHub only returns a public `email` field if the user chose to make
    # one public; fetch_github_primary_email (the caller) already tries the
    # more reliable /user/emails lookup first. On the rare chance that
    # genuinely returns nothing, fall back to GitHub's own noreply address
    # format (login@users.noreply.github.com is GitHub's real convention
    # for accounts with a private email, e.g. in git commit authorship) -
    # not a fabricated address, just the one GitHub itself would use.
    resolved_email = email or f"{github_id}+{username}@users.noreply.github.com"

    user = User(
        github_id=github_id,
        username=username,
        email=resolved_email,
        avatar_url=avatar_url,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        # Two concurrent first-time logins for the same GitHub account (or
        # an email collision with some other account) racing each other.
        # Finding the row this time is correct "find or create" behavior,
        # not an error to surface to the user - only still raise if the
        # row genuinely isn't there, which would mean the conflict was on
        # email, not github_id.
        db.rollback()
        existing = db.scalar(select(User).where(User.github_id == github_id))
        if existing is None:
            raise
        return existing

    db.refresh(user)
    if settings.SIGNUP_FREE_CREDITS > 0:
        grant_signup_credits(db, user.id, settings.SIGNUP_FREE_CREDITS)
        db.refresh(user)
    return user
