from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.pull_request import PullRequest
from app.schemas.pull_request import PullRequestCreate


def create_pull_request(db: Session, pr_data: PullRequestCreate) -> PullRequest:
    pr = PullRequest(
        repository_id=pr_data.repository_id,
        number=pr_data.number,
        title=pr_data.title,
        body=pr_data.body,
        state=pr_data.state,
        html_url=str(pr_data.html_url),
        user=pr_data.user,
    )

    db.add(pr)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # If PR already exists for this repository/number, return the existing one
        existing = get_pull_request_by_repo_and_number(db, pr_data.repository_id, pr_data.number)
        if existing is not None:
            return existing
        raise

    db.refresh(pr)
    return pr


def get_pull_request_by_id(db: Session, pr_id: int) -> PullRequest | None:
    statement = select(PullRequest).where(PullRequest.id == pr_id)
    return db.scalar(statement)


def get_pull_request_by_repo_and_number(db: Session, repository_id: int, number: int) -> PullRequest | None:
    statement = select(PullRequest).where(
        (PullRequest.repository_id == repository_id) & (PullRequest.number == number)
    )
    return db.scalar(statement)


def get_pull_requests_for_repository(db: Session, repository_id: int) -> list[PullRequest]:
    statement = select(PullRequest).where(PullRequest.repository_id == repository_id).order_by(PullRequest.id)
    return list(db.scalars(statement).all())


def delete_pull_request(db: Session, pr_id: int) -> bool:
    pr = get_pull_request_by_id(db, pr_id)

    if pr is None:
        return False

    db.delete(pr)
    db.commit()

    return True
