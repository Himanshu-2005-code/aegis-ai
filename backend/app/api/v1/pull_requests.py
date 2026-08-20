from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.pull_request import ChangedFileResponse, PullRequestCreate, PullRequestDiffResponse, PullRequestResponse
from app.services.errors import (
    DuplicatePullRequestError,
    PullRequestNotFoundError,
    RepositoryNotFoundError,
)
from app.services.pull_request_service import (
    create_pull_request,
    get_pull_request_by_id_or_raise,
    get_pull_request_or_raise,
    list_pull_requests_for_repository,
)
from app.models.changed_file import ChangedFile
from sqlalchemy import select

router = APIRouter(prefix="/repositories", tags=["pull_requests"])
diff_router = APIRouter(prefix="/pulls", tags=["pull_requests"])


@router.get("/{repository_id}/pulls", response_model=list[PullRequestResponse])
def list_pull_requests_endpoint(
    repository_id: int,
    db: Session = Depends(get_db),
) -> list[PullRequestResponse]:
    try:
        return list_pull_requests_for_repository(db, repository_id)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/{repository_id}/pulls/{number}", response_model=PullRequestResponse)
def get_pull_request_endpoint(
    repository_id: int,
    number: int,
    db: Session = Depends(get_db),
) -> PullRequestResponse:
    try:
        return get_pull_request_or_raise(db, repository_id, number)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except PullRequestNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post(
    "/{repository_id}/pulls",
    response_model=PullRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_pull_request_endpoint(
    repository_id: int,
    pr_data: PullRequestCreate,
    db: Session = Depends(get_db),
) -> PullRequestResponse:
    try:
        return create_pull_request(db, repository_id, pr_data)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except DuplicatePullRequestError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@diff_router.get("/{pull_request_id}/diff", response_model=PullRequestDiffResponse)
def get_pull_request_diff_endpoint(
    pull_request_id: int,
    db: Session = Depends(get_db),
) -> PullRequestDiffResponse:
    try:
        get_pull_request_by_id_or_raise(db, pull_request_id)
    except PullRequestNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    files = list(db.scalars(
        select(ChangedFile).where(ChangedFile.pull_request_id == pull_request_id).order_by(ChangedFile.filename)
    ).all())
    return PullRequestDiffResponse(pull_request_id=pull_request_id, files=files)
