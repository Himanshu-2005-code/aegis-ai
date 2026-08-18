import httpx

from app.integrations.github.schemas import (
    GitHubPullRequest,
    GitHubRepository,
)


class GitHubClient:
    BASE_URL = "https://api.github.com"

    def __init__(self):
        self.client = httpx.Client(
            base_url=self.BASE_URL,
            headers={
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            timeout=10.0,
        )

    def get_repository(
        self,
        owner: str,
        name: str,
    ) -> GitHubRepository:
        response = self.client.get(
            f"/repos/{owner}/{name}",
        )

        response.raise_for_status()

        data = response.json()

        return GitHubRepository(
            id=data["id"],
            name=data["name"],
            full_name=data["full_name"],
            owner=data["owner"]["login"],
            html_url=data["html_url"],
            default_branch=data["default_branch"],
            language=data.get("language"),
        )

    def get_pull_request(
        self,
        owner: str,
        name: str,
        number: int,
    ) -> GitHubPullRequest:
        response = self.client.get(
            f"/repos/{owner}/{name}/pulls/{number}",
        )

        response.raise_for_status()

        data = response.json()

        return GitHubPullRequest(
            number=data["number"],
            title=data["title"],
            body=data["body"],
            state=data["state"],
            html_url=data["html_url"],
            user=data["user"]["login"],
            source_branch=data["head"]["ref"],
            target_branch=data["base"]["ref"],
            changed_files=data["changed_files"],
            additions=data["additions"],
            deletions=data["deletions"],
        )

    def close(self) -> None:
        self.client.close()