from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.repository import (
    RepositoryCreate,
    RepositoryResponse,
    RepositoryUpdate,
)
from app.services.repository import (
    create_repository,
    delete_repository,
    get_repositories,
    get_repository,
    update_repository,
)

router = APIRouter(prefix="/repositories", tags=["repositories"])


@router.post(
    "",
    response_model=RepositoryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_repository_endpoint(
    repository_data: RepositoryCreate,
    db: Session = Depends(get_db),
):
    try:
        return create_repository(db, repository_data)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        )


@router.get(
    "",
    response_model=list[RepositoryResponse],
)
def get_repositories_endpoint(
    db: Session = Depends(get_db),
):
    return get_repositories(db)


@router.get(
    "/{repository_id}",
    response_model=RepositoryResponse,
)
def get_repository_endpoint(
    repository_id: int,
    db: Session = Depends(get_db),
):
    repository = get_repository(db, repository_id)

    if repository is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found",
        )

    return repository


@router.put(
    "/{repository_id}",
    response_model=RepositoryResponse,
)
def update_repository_endpoint(
    repository_id: int,
    repository_data: RepositoryUpdate,
    db: Session = Depends(get_db),
):
    repository = update_repository(
        db,
        repository_id,
        repository_data,
    )

    if repository is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found",
        )

    return repository


@router.delete(
    "/{repository_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_repository_endpoint(
    repository_id: int,
    db: Session = Depends(get_db),
):
    deleted = delete_repository(db, repository_id)

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found",
        )