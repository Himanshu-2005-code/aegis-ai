from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.pull_request import PullRequest
from app.schemas.pull_request import PullRequestCreate
from app.services.errors import DuplicatePullRequestError, PullRequestNotFoundError
from app.services.repository_service import get_repository_or_raise


def list_pull_requests_for_repository(db: Session, repository_id: int) -> list[PullRequest]:
    get_repository_or_raise(db, repository_id)
    statement = (
        select(PullRequest)
        .where(PullRequest.repository_id == repository_id)
        .order_by(PullRequest.number.desc())
    )
    return list(db.scalars(statement).all())


def get_pull_request_or_none(db: Session, repository_id: int, number: int) -> PullRequest | None:
    statement = select(PullRequest).where(
        PullRequest.repository_id == repository_id,
        PullRequest.number == number,
    )
    return db.scalar(statement)


def get_pull_request_by_id_or_none(db: Session, pull_request_id: int) -> PullRequest | None:
    statement = select(PullRequest).where(PullRequest.id == pull_request_id)
    return db.scalar(statement)


def get_pull_request_by_id_or_raise(db: Session, pull_request_id: int) -> PullRequest:
    pull_request = get_pull_request_by_id_or_none(db, pull_request_id)
    if pull_request is None:
        raise PullRequestNotFoundError("Pull request not found")
    return pull_request


def get_pull_request_or_raise(db: Session, repository_id: int, number: int) -> PullRequest:
    get_repository_or_raise(db, repository_id)
    pull_request = get_pull_request_or_none(db, repository_id, number)
    if pull_request is None:
        raise PullRequestNotFoundError("Pull request not found")
    return pull_request


def create_pull_request(db: Session, repository_id: int, payload: PullRequestCreate) -> PullRequest:
    get_repository_or_raise(db, repository_id)
    pull_request = PullRequest(
        repository_id=repository_id,
        number=payload.number,
        title=payload.title,
        description=payload.description,
        author=payload.author,
        source_branch=payload.source_branch,
        target_branch=payload.target_branch,
        state=payload.state,
        github_url=payload.github_url,
        head_sha=payload.head_sha,
        github_created_at=payload.github_created_at,
        github_updated_at=payload.github_updated_at,
        changed_files=payload.changed_files,
        additions=payload.additions,
        deletions=payload.deletions,
    )
    db.add(pull_request)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicatePullRequestError("Pull request number already exists for this repository") from exc

    db.refresh(pull_request)
    return pull_request
