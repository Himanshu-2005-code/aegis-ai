from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.repository import Repository
from app.schemas.repository import RepositoryCreate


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

def get_repositories(
    db: Session,
) -> list[Repository]:
    statement = select(Repository).order_by(Repository.id)

    return list(db.scalars(statement).all())
