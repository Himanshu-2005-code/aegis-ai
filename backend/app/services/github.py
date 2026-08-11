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


import httpx

def get_github_pull_request(
    owner: str,
    name: str,
    number: int,
) -> GitHubPullRequest:
    client = GitHubClient()

    try:
        try:
            return client.get_pull_request(
                owner,
                name,
                number,
            )
        except httpx.HTTPStatusError as exc:
            # Surface a clear service-layer error for the caller to handle
            if exc.response.status_code == 404:
                raise ValueError("GitHub pull request not found") from exc
            raise RuntimeError(f"GitHub returned error {exc.response.status_code}") from exc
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


def import_github_pull_request(
    db: Session,
    owner: str,
    name: str,
    number: int,
):
    """Fetch a pull request from GitHub, ensure the repository is imported, and persist the PR linked to the repository."""
    # Fetch PR metadata from GitHub
    github_pr = get_github_pull_request(owner, name, number)

    # Ensure repository exists (idempotent)
    repository = import_github_repository(db, owner, name)

    # Create pull request in DB
    from app.schemas.pull_request import PullRequestCreate
    from app.services.pull_request import create_pull_request

    pr_data = PullRequestCreate(
        repository_id=repository.id,
        number=github_pr.number,
        title=github_pr.title,
        body=github_pr.body,
        state=github_pr.state,
        html_url=github_pr.html_url,
        user=github_pr.user,
    )

    pr = create_pull_request(db, pr_data)

    return pr
