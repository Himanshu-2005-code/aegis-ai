from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.integrations.github.schemas import GitHubPullRequest, GitHubRepository
from app.schemas.pull_request import PullRequestResponse
from app.schemas.repository import RepositoryResponse
from app.services.errors import DuplicatePullRequestError, DuplicateRepositoryError
from app.services.github import (
    get_github_pull_request,
    get_github_repository,
    import_github_pull_request,
    import_github_repository,
)

router = APIRouter(prefix="/github", tags=["github"])


@router.get("/repositories/{owner}/{name}", response_model=GitHubRepository)
def get_github_repository_endpoint(owner: str, name: str) -> GitHubRepository:
    return get_github_repository(owner, name)


@router.post(
    "/repositories/{owner}/{name}/import",
    response_model=RepositoryResponse,
    status_code=status.HTTP_201_CREATED,
)
def import_github_repository_endpoint(
    owner: str,
    name: str,
    db: Session = Depends(get_db),
) -> RepositoryResponse:
    try:
        return import_github_repository(db, owner, name)
    except DuplicateRepositoryError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.get("/repositories/{owner}/{name}/pulls/{number}", response_model=GitHubPullRequest)
def get_github_pull_request_endpoint(owner: str, name: str, number: int) -> GitHubPullRequest:
    try:
        return get_github_pull_request(owner, name, number)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post(
    "/repositories/{owner}/{name}/pulls/{number}/import",
    response_model=PullRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def import_github_pull_request_endpoint(
    owner: str,
    name: str,
    number: int,
    db: Session = Depends(get_db),
) -> PullRequestResponse:
    try:
        return import_github_pull_request(db, owner, name, number)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except DuplicateRepositoryError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except DuplicatePullRequestError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
