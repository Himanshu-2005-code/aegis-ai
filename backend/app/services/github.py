from sqlalchemy.orm import Session

from app.integrations.github.client import GitHubClient
from app.integrations.github.schemas import (
    GitHubPullRequest,
    GitHubRepository,
)
from app.schemas.repository import RepositoryCreate, RepositoryResponse
from app.services.repository import create_repository


def get_github_repository(
    owner: str,
    name: str,
) -> GitHubRepository:
    client = GitHubClient()

    try:
        return client.get_repository(owner, name)
    finally:
        client.close()


def get_github_pull_request(
    owner: str,
    name: str,
    number: int,
) -> GitHubPullRequest:
    client = GitHubClient()

    try:
        return client.get_pull_request(
            owner,
            name,
            number,
        )
    finally:
        client.close()


def import_github_repository(
    db: Session,
    owner: str,
    name: str,
) -> RepositoryResponse:
    github_repository = get_github_repository(owner, name)

    repository_data = RepositoryCreate(
        github_id=github_repository.id,
        owner=github_repository.owner,
        name=github_repository.name,
        url=github_repository.html_url,
    )

    repository = create_repository(
        db,
        repository_data,
    )

    return repository