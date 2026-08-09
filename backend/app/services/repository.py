from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.repository import Repository
from app.schemas.repository import RepositoryCreate, RepositoryUpdate

def create_repository(
    db: Session,
    repository_data: RepositoryCreate,
) -> Repository:
    repository = Repository(
        github_id=repository_data.github_id,
        owner=repository_data.owner,
        name=repository_data.name,
        url=str(repository_data.url),
    )

    db.add(repository)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ValueError("Repository with this github_id already exists")

    db.refresh(repository)

    return repository


def get_repository(
    db: Session,
    repository_id: int,
) -> Repository | None:
    statement = select(Repository).where(
        Repository.id == repository_id
    )

    return db.scalar(statement)

def update_repository(
    db: Session,
    repository_id: int,
    repository_data: RepositoryUpdate,
) -> Repository | None:
    repository = get_repository(db, repository_id)

    if repository is None:
        return None

    update_data = repository_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        if field == "url":
            value = str(value)

        setattr(repository, field, value)

    db.commit()
    db.refresh(repository)

    return repository


def get_repositories(
    db: Session,
) -> list[Repository]:
    statement = select(Repository).order_by(Repository.id)

    return list(db.scalars(statement).all())


def delete_repository(
    db: Session,
    repository_id: int,
) -> bool:
    repository = get_repository(db, repository_id)

    if repository is None:
        return False

    db.delete(repository)
    db.commit()

    return True