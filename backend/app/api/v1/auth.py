import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.integrations.github.oauth import (
    GitHubOAuthError,
    build_authorize_url,
    exchange_code_for_token,
    fetch_github_primary_email,
    fetch_github_profile,
)
from app.models.user import User
from app.schemas.user import UserResponse
from app.services.auth_service import SESSION_COOKIE_NAME, SESSION_TTL, create_session_token, find_or_create_user

router = APIRouter(prefix="/auth", tags=["auth"])

STATE_COOKIE_NAME = "aegis_oauth_state"
STATE_COOKIE_MAX_AGE = 600  # 10 minutes - only needs to survive the GitHub round trip


@router.get("/github/login")
def github_login() -> RedirectResponse:
    state = secrets.token_urlsafe(32)
    authorize_url = build_authorize_url(
        client_id=settings.GITHUB_CLIENT_ID,
        redirect_uri=settings.GITHUB_OAUTH_REDIRECT_URI,
        state=state,
    )
    response = RedirectResponse(authorize_url, status_code=status.HTTP_302_FOUND)
    response.set_cookie(
        STATE_COOKIE_NAME,
        state,
        max_age=STATE_COOKIE_MAX_AGE,
        httponly=True,
        samesite="lax",
        secure=not settings.DEBUG,
    )
    return response


@router.get("/github/callback")
def github_callback(
    request: Request,
    code: str,
    state: str,
    db: Session = Depends(get_db),
) -> RedirectResponse:
    expected_state = request.cookies.get(STATE_COOKIE_NAME)
    if not expected_state or state != expected_state:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OAuth state mismatch - please try logging in again",
        )

    try:
        access_token = exchange_code_for_token(
            client_id=settings.GITHUB_CLIENT_ID,
            client_secret=settings.GITHUB_CLIENT_SECRET,
            code=code,
            redirect_uri=settings.GITHUB_OAUTH_REDIRECT_URI,
        )
        profile = fetch_github_profile(access_token)
        email = fetch_github_primary_email(access_token)
    except GitHubOAuthError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    user = find_or_create_user(
        db,
        github_id=profile["github_id"],
        username=profile["username"],
        email=email,
        avatar_url=profile["avatar_url"],
    )

    session_token = create_session_token(user.id)
    response = RedirectResponse(settings.FRONTEND_URL, status_code=status.HTTP_302_FOUND)
    response.delete_cookie(STATE_COOKIE_NAME)
    response.set_cookie(
        SESSION_COOKIE_NAME,
        session_token,
        max_age=int(SESSION_TTL.total_seconds()),
        httponly=True,
        samesite="lax",
        secure=not settings.DEBUG,
    )
    return response


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.post("/logout")
def logout(response: Response) -> dict[str, str]:
    # Called via fetch/axios from the frontend, not a browser navigation,
    # so this clears the cookie and returns plain JSON rather than
    # redirecting anywhere.
    response.delete_cookie(SESSION_COOKIE_NAME)
    return {"status": "logged_out"}
