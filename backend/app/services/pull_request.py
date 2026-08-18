from sqlalchemy.orm import Session

from app.schemas.pull_request import PullRequestCreate
from app.services.pull_request_service import (
    create_pull_request as _create_pull_request,
    get_pull_request_by_id_or_none as get_pull_request_by_id,
    get_pull_request_or_none as get_pull_request_by_repo_and_number,
    list_pull_requests_for_repository as get_pull_requests_for_repository,
)


def create_pull_request(db: Session, *args: object) -> object:
    if len(args) == 2 and isinstance(args[0], int) and isinstance(args[1], PullRequestCreate):
        return _create_pull_request(db, args[0], args[1])

    if len(args) == 1 and isinstance(args[0], PullRequestCreate):
        repository_id = getattr(args[0], "repository_id", None)
        if isinstance(repository_id, int):
            return _create_pull_request(db, repository_id, args[0])

    raise ValueError("Expected create_pull_request(db, repository_id, pull_request_data)")


def delete_pull_request(db: Session, pr_id: int) -> bool:
    pull_request = get_pull_request_by_id(db, pr_id)
    if pull_request is None:
        return False
    db.delete(pull_request)
    db.commit()
    return True


__all__ = [
    "create_pull_request",
    "get_pull_request_by_id",
    "get_pull_request_by_repo_and_number",
    "get_pull_requests_for_repository",
    "delete_pull_request",
]
