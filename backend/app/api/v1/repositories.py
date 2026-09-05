from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.repository import RepositoryCreate, RepositoryResponse, RepositorySyncResponse, RepositoryUpdate
from app.services.errors import (
    DatabaseOperationError,
    DuplicateRepositoryError,
    GitHubMalformedResponseError,
    GitHubNotFoundError,
    GitHubRateLimitError,
    GitHubSyncError,
    GitHubUnauthorizedError,
    RepositoryNotFoundError,
)
from app.services.github_sync_service import synchronize_repository
from app.services.repository_service import (
    create_repository,
    delete_repository,
    get_repository_or_raise,
    list_repositories,
    update_repository,
)

router = APIRouter(prefix="/repositories", tags=["repositories"])


@router.get("", response_model=list[RepositoryResponse])
def list_repositories_endpoint(db: Session = Depends(get_db)) -> list[RepositoryResponse]:
    return list_repositories(db)


@router.get("/{repository_id}", response_model=RepositoryResponse)
def get_repository_endpoint(repository_id: int, db: Session = Depends(get_db)) -> RepositoryResponse:
    try:
        return get_repository_or_raise(db, repository_id)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("", response_model=RepositoryResponse, status_code=status.HTTP_201_CREATED)
def create_repository_endpoint(
    repository_data: RepositoryCreate,
    db: Session = Depends(get_db),
) -> RepositoryResponse:
    try:
        return create_repository(db, repository_data)
    except DuplicateRepositoryError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.put("/{repository_id}", response_model=RepositoryResponse)
def update_repository_endpoint(
    repository_id: int,
    repository_data: RepositoryUpdate,
    db: Session = Depends(get_db),
) -> RepositoryResponse:
    try:
        return update_repository(db, repository_id, repository_data)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except DuplicateRepositoryError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.delete("/{repository_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_repository_endpoint(repository_id: int, db: Session = Depends(get_db)) -> None:
    try:
        delete_repository(db, repository_id)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/{repository_id}/sync", response_model=RepositorySyncResponse)
def synchronize_repository_endpoint(
    repository_id: int,
    db: Session = Depends(get_db),
) -> RepositorySyncResponse:
    try:
        return synchronize_repository(db, repository_id)
    except RepositoryNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except GitHubNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except GitHubUnauthorizedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    except GitHubRateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except GitHubMalformedResponseError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    except GitHubSyncError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    except DatabaseOperationError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc
