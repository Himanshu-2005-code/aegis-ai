from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.repository import Repository
from app.schemas.repository import RepositoryCreate, RepositoryUpdate
from app.services.errors import DuplicateRepositoryError, RepositoryNotFoundError


def list_repositories(db: Session) -> list[Repository]:
    statement = select(Repository).order_by(Repository.id)
    return list(db.scalars(statement).all())


def get_repository_or_none(db: Session, repository_id: int) -> Repository | None:
    statement = select(Repository).where(Repository.id == repository_id)
    return db.scalar(statement)


def get_repository_or_raise(db: Session, repository_id: int) -> Repository:
    repository = get_repository_or_none(db, repository_id)
    if repository is None:
        raise RepositoryNotFoundError("Repository not found")
    return repository


def get_repository_by_github_id(db: Session, github_id: int) -> Repository | None:
    statement = select(Repository).where(Repository.github_id == github_id)
    return db.scalar(statement)


def create_repository(db: Session, payload: RepositoryCreate) -> Repository:
    repository = Repository(
        github_id=payload.github_id,
        owner=payload.owner,
        name=payload.name,
        full_name=payload.full_name,
        url=str(payload.url),
        default_branch=payload.default_branch,
        language=payload.language,
        status=payload.status,
    )
    db.add(repository)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateRepositoryError("Repository already exists") from exc

    db.refresh(repository)
    return repository


def update_repository(db: Session, repository_id: int, payload: RepositoryUpdate) -> Repository:
    repository = get_repository_or_raise(db, repository_id)
    update_data = payload.model_dump(exclude_unset=True)

    for field_name, value in update_data.items():
        if field_name == "url" and value is not None:
            value = str(value)
        setattr(repository, field_name, value)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateRepositoryError("Repository already exists") from exc

    db.refresh(repository)
    return repository


def delete_repository(db: Session, repository_id: int) -> None:
    repository = get_repository_or_raise(db, repository_id)
    db.delete(repository)
    db.commit()
