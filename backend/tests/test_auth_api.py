from unittest.mock import patch

from app.integrations.github.oauth import GitHubOAuthError
from app.models.user import User
from app.services.auth_service import SESSION_COOKIE_NAME, create_session_token


def test_github_login_redirects_to_github_and_sets_a_state_cookie(client):
    response = client.get("/api/v1/auth/github/login", follow_redirects=False)

    assert response.status_code == 302
    assert response.headers["location"].startswith("https://github.com/login/oauth/authorize?")
    assert "aegis_oauth_state" in response.cookies


def test_me_requires_authentication(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_me_returns_the_logged_in_user(client, db_session):
    # Must use db_session (the test-database fixture), not a fresh
    # app.db.session.SessionLocal() - that binds to the real configured
    # database, not TEST_DATABASE_URL, and the user would be invisible to
    # the client fixture's own (test-database) get_db override.
    user = User(username="octocat", email="octocat@example.com", github_id=583231)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    token = create_session_token(user.id)
    client.cookies.set(SESSION_COOKIE_NAME, token)

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 200
    body = response.json()
    assert body["username"] == "octocat"
    assert body["credits_balance"] == 0


def test_me_rejects_a_garbage_session_cookie(client):
    client.cookies.set(SESSION_COOKIE_NAME, "not-a-real-token")

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_callback_rejects_a_state_that_does_not_match_the_cookie(client):
    client.cookies.set("aegis_oauth_state", "expected-state")

    response = client.get(
        "/api/v1/auth/github/callback",
        params={"code": "some-code", "state": "wrong-state"},
        follow_redirects=False,
    )

    assert response.status_code == 400


def test_callback_rejects_when_there_is_no_state_cookie_at_all(client):
    response = client.get(
        "/api/v1/auth/github/callback",
        params={"code": "some-code", "state": "whatever"},
        follow_redirects=False,
    )

    assert response.status_code == 400


def test_callback_logs_in_a_new_user_and_sets_the_session_cookie(client):
    client.cookies.set("aegis_oauth_state", "good-state")

    with patch("app.api.v1.auth.exchange_code_for_token", return_value="gho_fake") as mock_exchange, patch(
        "app.api.v1.auth.fetch_github_profile",
        return_value={"github_id": 1296269, "username": "octocat", "avatar_url": None},
    ), patch("app.api.v1.auth.fetch_github_primary_email", return_value="octocat@example.com"):
        response = client.get(
            "/api/v1/auth/github/callback",
            params={"code": "the-code", "state": "good-state"},
            follow_redirects=False,
        )

    mock_exchange.assert_called_once()
    assert response.status_code == 302
    assert "aegis_session" in response.cookies
    # The one-time state cookie is consumed, not left lying around.
    assert response.cookies.get("aegis_oauth_state") in (None, "", '""')


def test_callback_surfaces_a_real_error_when_github_rejects_the_exchange(client):
    client.cookies.set("aegis_oauth_state", "good-state")

    with patch("app.api.v1.auth.exchange_code_for_token", side_effect=GitHubOAuthError("bad code")):
        response = client.get(
            "/api/v1/auth/github/callback",
            params={"code": "bad-code", "state": "good-state"},
            follow_redirects=False,
        )

    assert response.status_code == 502


def test_logout_clears_the_session_cookie(client):
    client.cookies.set(SESSION_COOKIE_NAME, "whatever")

    response = client.post("/api/v1/auth/logout")

    assert response.status_code == 200
    assert response.json() == {"status": "logged_out"}
    assert response.cookies.get(SESSION_COOKIE_NAME) in (None, "", '""')
