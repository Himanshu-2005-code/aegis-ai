from urllib.parse import urlencode

import httpx

GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_USER_URL = "https://api.github.com/user"
GITHUB_USER_EMAILS_URL = "https://api.github.com/user/emails"

# read:user for profile (avatar, login), user:email because GitHub's /user
# endpoint only includes `email` when the user has made one public - most
# don't, so the primary-email lookup below is the reliable path.
OAUTH_SCOPE = "read:user user:email"


class GitHubOAuthError(Exception):
    """Raised when any step of the OAuth exchange fails or GitHub's
    response is missing data this flow depends on."""


def build_authorize_url(client_id: str, redirect_uri: str, state: str) -> str:
    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": OAUTH_SCOPE,
        "state": state,
    }
    return f"{GITHUB_AUTHORIZE_URL}?{urlencode(params)}"


def exchange_code_for_token(client_id: str, client_secret: str, code: str, redirect_uri: str) -> str:
    try:
        response = httpx.post(
            GITHUB_TOKEN_URL,
            headers={"Accept": "application/json"},
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "code": code,
                "redirect_uri": redirect_uri,
            },
            timeout=10.0,
        )
        response.raise_for_status()
        data = response.json()
    except httpx.HTTPError as exc:
        raise GitHubOAuthError("Unable to reach GitHub to exchange the authorization code") from exc

    if "error" in data:
        # GitHub returns 200 with an error field for things like an
        # expired/already-used code, rather than a non-2xx status.
        raise GitHubOAuthError(data.get("error_description", data["error"]))

    access_token = data.get("access_token")
    if not access_token:
        raise GitHubOAuthError("GitHub's token response did not include an access token")
    return access_token


def fetch_github_profile(access_token: str) -> dict:
    """Returns {"github_id": int, "username": str, "avatar_url": str | None}."""
    data = _get_json(GITHUB_USER_URL, access_token)
    try:
        return {
            "github_id": data["id"],
            "username": data["login"],
            "avatar_url": data.get("avatar_url"),
        }
    except KeyError as exc:
        raise GitHubOAuthError("GitHub's user profile response is missing required data") from exc


def fetch_github_primary_email(access_token: str) -> str | None:
    """The primary, verified email for this account, or None if GitHub
    genuinely has none on file (rare - most accounts have at least a
    verified noreply address once user:email is granted)."""
    emails = _get_json(GITHUB_USER_EMAILS_URL, access_token)
    if not isinstance(emails, list):
        raise GitHubOAuthError("GitHub's email list response has an unexpected shape")

    for entry in emails:
        if isinstance(entry, dict) and entry.get("primary") and entry.get("verified"):
            email = entry.get("email")
            if isinstance(email, str) and email:
                return email
    return None


def _get_json(url: str, access_token: str) -> object:
    try:
        response = httpx.get(
            url,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/vnd.github+json",
            },
            timeout=10.0,
        )
        response.raise_for_status()
        return response.json()
    except httpx.HTTPError as exc:
        raise GitHubOAuthError(f"Unable to reach GitHub ({url})") from exc
