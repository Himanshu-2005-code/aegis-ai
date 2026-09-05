from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.integrations.github.client import (
    GitHubClient,
    GitHubClientError,
    GitHubMalformedResponseError as ClientMalformedResponseError,
    GitHubRateLimitError as ClientRateLimitError,
    GitHubRepositoryNotFoundError,
    GitHubUnauthorizedError as ClientUnauthorizedError,
)
from app.integrations.github.schemas import GitHubChangedFile, GitHubPullRequest, GitHubRepository
from app.models.changed_file import ChangedFile
from app.models.pull_request import PullRequest
from app.models.repository import Repository
from app.schemas.repository import RepositorySyncResponse
from app.services.errors import (
    DatabaseOperationError,
    GitHubMalformedResponseError,
    GitHubNotFoundError,
    GitHubRateLimitError,
    GitHubSyncError,
    GitHubUnauthorizedError,
    RepositoryNotFoundError,
)


def synchronize_repository(db: Session, repository_id: int) -> RepositorySyncResponse:
    repository = db.get(Repository, repository_id)
    if repository is None:
        raise RepositoryNotFoundError("Repository not found")
    owner, name = _repository_identity(repository)

    client = GitHubClient()
    try:
        github_repository = client.get_repository(owner, name)
        github_pull_requests = client.get_pull_requests(owner, name)
        changed_files_by_number = {
            pull_request.number: client.get_pull_request_files(owner, name, pull_request.number)
            for pull_request in github_pull_requests
        }
    except GitHubRepositoryNotFoundError as exc:
        raise GitHubNotFoundError(str(exc)) from exc
    except ClientUnauthorizedError as exc:
        raise GitHubUnauthorizedError(str(exc)) from exc
    except ClientRateLimitError as exc:
        raise GitHubRateLimitError(str(exc)) from exc
    except ClientMalformedResponseError as exc:
        raise GitHubMalformedResponseError(str(exc)) from exc
    except GitHubClientError as exc:
        raise GitHubSyncError(str(exc)) from exc
    finally:
        client.close()

    try:
        _apply_repository(repository, github_repository)
        files_synced = 0
        for github_pr in github_pull_requests:
            pull_request = _upsert_pull_request(db, repository, github_pr)
            for github_file in changed_files_by_number[github_pr.number]:
                _upsert_changed_file(db, pull_request, github_file)
                files_synced += 1
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise DatabaseOperationError("Unable to persist repository synchronization") from exc
    except Exception:
        db.rollback()
        raise

    return RepositorySyncResponse(
        repository_id=repository.id,
        pull_requests_synced=len(github_pull_requests),
        files_synced=files_synced,
        status="completed",
    )


def _repository_identity(repository: Repository) -> tuple[str, str]:
    owner = repository.owner.strip()
    name = repository.name.strip()
    if not owner or not name or "/" in owner or "/" in name:
        raise GitHubSyncError("Repository has an invalid GitHub owner/name identity")
    return owner, name


def _apply_repository(repository: Repository, github_repository: GitHubRepository) -> None:
    repository.github_id = github_repository.id
    repository.owner = github_repository.owner
    repository.name = github_repository.name
    repository.full_name = github_repository.full_name
    repository.url = str(github_repository.html_url)
    repository.default_branch = github_repository.default_branch
    repository.language = github_repository.language
    repository.status = "active"


def _upsert_pull_request(db: Session, repository: Repository, github_pr: GitHubPullRequest) -> PullRequest:
    pull_request = db.scalar(select(PullRequest).where(
        PullRequest.repository_id == repository.id,
        PullRequest.number == github_pr.number,
    ))
    if pull_request is None:
        pull_request = PullRequest(repository_id=repository.id, number=github_pr.number)
        db.add(pull_request)
    pull_request.title = github_pr.title
    pull_request.description = github_pr.body
    pull_request.author = github_pr.user
    pull_request.source_branch = github_pr.source_branch
    pull_request.target_branch = github_pr.target_branch
    pull_request.state = github_pr.state
    pull_request.github_url = str(github_pr.html_url)
    pull_request.head_sha = github_pr.sha
    pull_request.github_created_at = github_pr.created_at
    pull_request.github_updated_at = github_pr.updated_at
    pull_request.changed_files = github_pr.changed_files
    pull_request.additions = github_pr.additions
    pull_request.deletions = github_pr.deletions
    db.flush()
    return pull_request


def _upsert_changed_file(db: Session, pull_request: PullRequest, github_file: GitHubChangedFile) -> ChangedFile:
    changed_file = db.scalar(select(ChangedFile).where(
        ChangedFile.pull_request_id == pull_request.id,
        ChangedFile.filename == github_file.filename,
    ))
    if changed_file is None:
        changed_file = ChangedFile(pull_request_id=pull_request.id, filename=github_file.filename)
        db.add(changed_file)
    changed_file.github_file_sha = github_file.sha
    changed_file.previous_filename = github_file.previous_filename
    changed_file.status = github_file.status
    changed_file.additions = github_file.additions
    changed_file.deletions = github_file.deletions
    changed_file.changes = github_file.changes
    changed_file.blob_url = str(github_file.blob_url) if github_file.blob_url else None
    changed_file.raw_url = str(github_file.raw_url) if github_file.raw_url else None
    changed_file.patch = github_file.patch
    return changed_file
