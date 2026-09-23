from sqlalchemy.orm import Session

from app.integrations.github.client import GitHubClient
from app.integrations.github.schemas import GitHubPullRequest, GitHubRepository
from app.schemas.pull_request import PullRequestCreate
from app.schemas.repository import RepositoryCreate
from app.services.errors import DuplicateRepositoryError
from app.services.github_sync_service import _upsert_changed_file
from app.services.pull_request_service import create_pull_request
from app.services.repository_service import create_repository, get_repository_by_github_id


def get_github_repository(owner: str, name: str) -> GitHubRepository:
    client = GitHubClient()
    try:
        return client.get_repository(owner, name)
    finally:
        client.close()


def get_github_pull_request(owner: str, name: str, number: int) -> GitHubPullRequest:
    client = GitHubClient()
    try:
        return client.get_pull_request(owner, name, number)
    finally:
        client.close()


def import_github_repository(db: Session, owner: str, name: str):
    github_repository = get_github_repository(owner, name)
    repository_data = RepositoryCreate(
        github_id=github_repository.id,
        owner=github_repository.owner,
        name=github_repository.name,
        full_name=github_repository.full_name,
        url=github_repository.html_url,
        default_branch=github_repository.default_branch,
        language=github_repository.language,
        status="active",
    )
    try:
        return create_repository(db, repository_data)
    except DuplicateRepositoryError:
        existing_repository = get_repository_by_github_id(db, github_repository.id)
        if existing_repository is None:
            raise
        return existing_repository


def import_github_pull_request(db: Session, owner: str, name: str, number: int):
    # Fetch everything from GitHub before writing anything, so a failed call
    # can't leave a half-imported pull request behind.
    client = GitHubClient()
    try:
        github_pr = client.get_pull_request(owner, name, number)
        github_files = client.get_pull_request_files(owner, name, number)
    finally:
        client.close()

    repository = import_github_repository(db, owner, name)
    pr_data = PullRequestCreate(
        number=github_pr.number,
        title=github_pr.title,
        description=github_pr.body,
        author=github_pr.user,
        source_branch=github_pr.source_branch,
        target_branch=github_pr.target_branch,
        state=github_pr.state,
        github_url=str(github_pr.html_url),
        head_sha=github_pr.sha,
        github_created_at=github_pr.created_at,
        github_updated_at=github_pr.updated_at,
        changed_files=github_pr.changed_files,
        additions=github_pr.additions,
        deletions=github_pr.deletions,
    )
    pull_request = create_pull_request(db, repository.id, pr_data)

    # Persist the changed files the same way repository sync does, so an
    # imported pull request - including a closed or merged one, which sync
    # skips - is ready for analysis straight away.
    for github_file in github_files:
        _upsert_changed_file(db, pull_request, github_file)
    db.commit()
    db.refresh(pull_request)
    return pull_request
