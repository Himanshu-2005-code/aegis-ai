import httpx
import pytest

from app.integrations.github import oauth
from app.integrations.github.oauth import (
    GitHubOAuthError,
    build_authorize_url,
    exchange_code_for_token,
    fetch_github_primary_email,
    fetch_github_profile,
)


def _response(status_code: int, json_body=None, method: str = "GET", url: str = "https://example.test") -> httpx.Response:
    # httpx.Response built directly (not returned by a real client/transport)
    # has no `.request` attached, which raise_for_status() needs - it
    # raises a RuntimeError instead of the expected HTTPStatusError without
    # this. Every fake response in this file needs one attached.
    response = httpx.Response(status_code, json=json_body)
    response.request = httpx.Request(method, url)
    return response


def test_build_authorize_url_includes_required_params():
    url = build_authorize_url(client_id="abc123", redirect_uri="http://localhost/callback", state="xyz")

    assert url.startswith("https://github.com/login/oauth/authorize?")
    assert "client_id=abc123" in url
    assert "state=xyz" in url
    assert "scope=read" in url  # exact encoding of "read:user user:email" varies, prefix is enough


def test_exchange_code_for_token_returns_the_access_token(monkeypatch):
    def fake_post(url, headers=None, data=None, timeout=None):
        assert url == oauth.GITHUB_TOKEN_URL
        return _response(200, {"access_token": "gho_fake123", "scope": "read:user"}, method="POST", url=url)

    monkeypatch.setattr(httpx, "post", fake_post)

    token = exchange_code_for_token(
        client_id="abc", client_secret="secret", code="the-code", redirect_uri="http://localhost/callback"
    )

    assert token == "gho_fake123"


def test_exchange_code_for_token_raises_on_githubs_inline_error(monkeypatch):
    # GitHub returns HTTP 200 with an "error" field for things like an
    # expired code - not a non-2xx status.
    def fake_post(url, headers=None, data=None, timeout=None):
        return _response(200, {"error": "bad_verification_code", "error_description": "expired"}, method="POST", url=url)

    monkeypatch.setattr(httpx, "post", fake_post)

    with pytest.raises(GitHubOAuthError):
        exchange_code_for_token(client_id="abc", client_secret="secret", code="bad", redirect_uri="x")


def test_exchange_code_for_token_raises_when_access_token_is_missing(monkeypatch):
    def fake_post(url, headers=None, data=None, timeout=None):
        return _response(200, {"scope": "read:user"}, method="POST", url=url)

    monkeypatch.setattr(httpx, "post", fake_post)

    with pytest.raises(GitHubOAuthError):
        exchange_code_for_token(client_id="abc", client_secret="secret", code="code", redirect_uri="x")


def test_exchange_code_for_token_raises_on_a_network_error(monkeypatch):
    def fake_post(url, headers=None, data=None, timeout=None):
        raise httpx.ConnectError("boom")

    monkeypatch.setattr(httpx, "post", fake_post)

    with pytest.raises(GitHubOAuthError):
        exchange_code_for_token(client_id="abc", client_secret="secret", code="code", redirect_uri="x")


def test_fetch_github_profile_parses_the_expected_fields(monkeypatch):
    def fake_get(url, headers=None, timeout=None):
        assert url == oauth.GITHUB_USER_URL
        return _response(
            200, {"id": 583231, "login": "octocat", "avatar_url": "https://example.test/a.png"}, url=url
        )

    monkeypatch.setattr(httpx, "get", fake_get)

    profile = fetch_github_profile("gho_fake123")

    assert profile == {"github_id": 583231, "username": "octocat", "avatar_url": "https://example.test/a.png"}


def test_fetch_github_profile_raises_when_required_fields_are_missing(monkeypatch):
    def fake_get(url, headers=None, timeout=None):
        return _response(200, {"id": 583231}, url=url)

    monkeypatch.setattr(httpx, "get", fake_get)

    with pytest.raises(GitHubOAuthError):
        fetch_github_profile("gho_fake123")


def test_fetch_github_primary_email_returns_the_primary_verified_address(monkeypatch):
    def fake_get(url, headers=None, timeout=None):
        return _response(
            200,
            [
                {"email": "secondary@example.test", "primary": False, "verified": True},
                {"email": "octocat@example.com", "primary": True, "verified": True},
            ],
            url=url,
        )

    monkeypatch.setattr(httpx, "get", fake_get)

    assert fetch_github_primary_email("gho_fake123") == "octocat@example.com"


def test_fetch_github_primary_email_ignores_an_unverified_primary_address(monkeypatch):
    def fake_get(url, headers=None, timeout=None):
        return _response(200, [{"email": "unverified@example.test", "primary": True, "verified": False}], url=url)

    monkeypatch.setattr(httpx, "get", fake_get)

    assert fetch_github_primary_email("gho_fake123") is None


def test_fetch_github_primary_email_returns_none_when_the_list_is_empty(monkeypatch):
    def fake_get(url, headers=None, timeout=None):
        return _response(200, [], url=url)

    monkeypatch.setattr(httpx, "get", fake_get)

    assert fetch_github_primary_email("gho_fake123") is None
