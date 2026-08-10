from app.integrations.github.client import GitHubClient
from app.integrations.github.schemas import GitHubRepository


def get_github_repository(
    owner: str,
    name: str,
) -> GitHubRepository:
    client = GitHubClient()

    try:
        return client.get_repository(owner, name)
    finally:
        client.close()