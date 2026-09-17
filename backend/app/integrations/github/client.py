import httpx

from app.core.config import settings
from app.integrations.github.schemas import (
    GitHubChangedFile,
    GitHubPullRequest,
    GitHubRepository,
)


class GitHubClientError(Exception):
    """Base error raised by the GitHub integration."""


class GitHubRepositoryNotFoundError(GitHubClientError):
    pass


class GitHubUnauthorizedError(GitHubClientError):
    pass


class GitHubRateLimitError(GitHubClientError):
    pass


class GitHubMalformedResponseError(GitHubClientError):
    pass


class GitHubMissingPatchError(GitHubClientError):
    pass


class GitHubValidationError(GitHubClientError):
    """Raised when GitHub rejects a request as semantically invalid (HTTP 422),
    e.g. a review comment referencing a diff position GitHub does not accept.
    """


class GitHubClient:
    BASE_URL = "https://api.github.com"

    def __init__(self):
        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        if settings.GITHUB_TOKEN:
            headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"

        self.client = httpx.Client(
            base_url=self.BASE_URL,
            headers=headers,
            timeout=10.0,
        )

    @staticmethod
    def _raise_for_error_status(response: httpx.Response) -> None:
        if response.status_code == 404:
            raise GitHubRepositoryNotFoundError("GitHub repository or pull request was not found")
        if response.status_code in {401, 403}:
            if response.headers.get("X-RateLimit-Remaining") == "0":
                raise GitHubRateLimitError("GitHub API rate limit has been reached")
            raise GitHubUnauthorizedError("GitHub access was denied; the repository may be private")
        if response.status_code == 429:
            raise GitHubRateLimitError("GitHub API rate limit has been reached")
        if response.status_code == 422:
            raise GitHubValidationError("GitHub rejected the request as invalid")
        if response.is_error:
            raise GitHubClientError(f"GitHub returned error {response.status_code}")

    def _get_json(self, path: str, params: dict[str, str | int] | None = None) -> object:
        try:
            response = self.client.get(path, params=params)
        except httpx.HTTPError as exc:
            raise GitHubClientError("Unable to reach GitHub") from exc

        self._raise_for_error_status(response)

        try:
            return response.json()
        except ValueError as exc:
            raise GitHubMalformedResponseError("GitHub returned malformed JSON") from exc

    def get_repository(
        self,
        owner: str,
        name: str,
    ) -> GitHubRepository:
        data = self._get_json(f"/repos/{owner}/{name}")
        if not isinstance(data, dict):
            raise GitHubMalformedResponseError("GitHub repository response has an invalid shape")
        try:
            return GitHubRepository(
                id=data["id"], name=data["name"], full_name=data["full_name"],
                owner=data["owner"]["login"], html_url=data["html_url"],
                default_branch=data["default_branch"], language=data.get("language"),
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise GitHubMalformedResponseError("GitHub repository response is missing required metadata") from exc

    def get_pull_requests(self, owner: str, name: str) -> list[GitHubPullRequest]:
        # Deliberately "open" rather than "all": Aegis reviews active pull
        # requests, not a repository's entire PR history. On a large, active
        # repository (thousands of closed/merged PRs), "all" pagination plus
        # a follow-up changed-files call per PR (see synchronize_repository)
        # could require thousands of GitHub API calls for a single sync -
        # enough to exhaust even an authenticated rate limit, and it always
        # exhausted the unauthenticated 60/hour limit almost immediately.
        return [self._to_pull_request(item) for item in self._get_paginated_list(
            f"/repos/{owner}/{name}/pulls", {"state": "open"}, "pull request"
        )]

    def get_pull_request(
        self,
        owner: str,
        name: str,
        number: int,
    ) -> GitHubPullRequest:
        data = self._get_json(f"/repos/{owner}/{name}/pulls/{number}")
        return self._to_pull_request(data)

    def get_pull_request_files(self, owner: str, name: str, number: int) -> list[GitHubChangedFile]:
        files: list[GitHubChangedFile] = []
        for item in self._get_paginated_list(f"/repos/{owner}/{name}/pulls/{number}/files", {}, "changed-file"):
            if not isinstance(item, dict):
                raise GitHubMalformedResponseError("GitHub changed-file response contains an invalid item")
            try:
                files.append(GitHubChangedFile(**item))
            except (ValueError, TypeError) as exc:
                raise GitHubMalformedResponseError("GitHub changed-file response is missing required data") from exc
        return files

    def _get_paginated_list(self, path: str, params: dict[str, str | int], resource_name: str) -> list[object]:
        page = 1
        items: list[object] = []
        while True:
            data = self._get_json(path, {**params, "per_page": 100, "page": page})
            if not isinstance(data, list):
                raise GitHubMalformedResponseError(f"GitHub {resource_name} response has an invalid shape")
            items.extend(data)
            if len(data) < 100:
                return items
            page += 1

    def get_pull_request_diff(self, owner: str, name: str, number: int) -> str:
        try:
            response = self.client.get(
                f"/repos/{owner}/{name}/pulls/{number}",
                headers={"Accept": "application/vnd.github.v3.diff"},
            )
        except httpx.HTTPError as exc:
            raise GitHubClientError("Unable to reach GitHub") from exc
        self._raise_for_error_status(response)
        if not response.text:
            raise GitHubMissingPatchError("GitHub did not provide unified diff content")
        return response.text

    def create_review(
        self,
        owner: str,
        name: str,
        number: int,
        commit_id: str,
        body: str,
        comments: list[dict[str, object]],
    ) -> dict:
        """Publish a single GitHub-native pull request review (one API call,
        one grouped review in GitHub's UI) rather than N individual comments.
        Always posted as event="COMMENT" - Aegis never approves or requests
        changes on its own; it only surfaces findings.
        """
        payload = {
            "commit_id": commit_id,
            "body": body,
            "event": "COMMENT",
            "comments": comments,
        }
        try:
            response = self.client.post(f"/repos/{owner}/{name}/pulls/{number}/reviews", json=payload)
        except httpx.HTTPError as exc:
            raise GitHubClientError("Unable to reach GitHub") from exc

        self._raise_for_error_status(response)

        try:
            data = response.json()
        except ValueError as exc:
            raise GitHubMalformedResponseError("GitHub returned malformed JSON") from exc
        if not isinstance(data, dict) or "id" not in data:
            raise GitHubMalformedResponseError("GitHub review response is missing an id")
        return data

    @staticmethod
    def _to_pull_request(data: object) -> GitHubPullRequest:
        if not isinstance(data, dict):
            raise GitHubMalformedResponseError("GitHub pull request response has an invalid shape")
        try:
            return GitHubPullRequest(
                number=data["number"], title=data["title"], body=data.get("body"), state=data["state"],
                html_url=data["html_url"], user=data["user"]["login"], sha=data["head"]["sha"],
                source_branch=data["head"]["ref"], target_branch=data["base"]["ref"],
                changed_files=data.get("changed_files", 0), additions=data.get("additions", 0),
                deletions=data.get("deletions", 0), created_at=data.get("created_at"), updated_at=data.get("updated_at"),
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise GitHubMalformedResponseError("GitHub pull request response is missing required data") from exc

    def close(self) -> None:
        self.client.close()
