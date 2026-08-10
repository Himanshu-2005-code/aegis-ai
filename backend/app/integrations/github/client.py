import httpx

from app.integrations.github.schemas import GitHubRepository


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
        )

    def close(self) -> None:
        self.client.close()