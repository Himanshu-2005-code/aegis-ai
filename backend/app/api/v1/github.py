from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.integrations.github.client import (
    GitHubClientError,
    GitHubMalformedResponseError,
    GitHubRateLimitError,
    GitHubRepositoryNotFoundError,
    GitHubUnauthorizedError,
)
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


def _github_http_exception(exc: GitHubClientError) -> HTTPException:
    if isinstance(exc, GitHubRepositoryNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    if isinstance(exc, GitHubUnauthorizedError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    if isinstance(exc, GitHubRateLimitError):
        return HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    if isinstance(exc, GitHubMalformedResponseError):
        return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))
    return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.get("/repositories/{owner}/{name}", response_model=GitHubRepository)
def get_github_repository_endpoint(owner: str, name: str) -> GitHubRepository:
    try:
        return get_github_repository(owner, name)
    except GitHubClientError as exc:
        raise _github_http_exception(exc) from exc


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
    except GitHubClientError as exc:
        raise _github_http_exception(exc) from exc
    except DuplicateRepositoryError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.get("/repositories/{owner}/{name}/pulls/{number}", response_model=GitHubPullRequest)
def get_github_pull_request_endpoint(owner: str, name: str, number: int) -> GitHubPullRequest:
    try:
        return get_github_pull_request(owner, name, number)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except GitHubClientError as exc:
        raise _github_http_exception(exc) from exc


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
    except GitHubClientError as exc:
        raise _github_http_exception(exc) from exc
    except DuplicateRepositoryError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except DuplicatePullRequestError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
