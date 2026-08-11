from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.integrations.github.schemas import GitHubRepository
from app.schemas.repository import RepositoryResponse
from app.services.github import (
    get_github_repository,
    import_github_repository,
)
from app.integrations.github.schemas import (
    GitHubPullRequest,
    GitHubRepository,
)

from app.services.github import (
    get_github_pull_request,
    get_github_repository,
    import_github_repository,
    # add import pull request service
    import_github_pull_request,
)


router = APIRouter(prefix="/github", tags=["github"])


@router.get(
    "/repositories/{owner}/{name}",
    response_model=GitHubRepository,
)
def get_github_repository_endpoint(
    owner: str,
    name: str,
):
    return get_github_repository(owner, name)


@router.post(
    "/repositories/{owner}/{name}/import",
    response_model=RepositoryResponse,
    status_code=201,
)
def import_github_repository_endpoint(
    owner: str,
    name: str,
    db: Session = Depends(get_db),
):
    return import_github_repository(
        db,
        owner,
        name,
    )

@router.get(
    "/repositories/{owner}/{name}/pulls/{number}",
    response_model=GitHubPullRequest,
)
def get_github_pull_request_endpoint(
    owner: str,
    name: str,
    number: int,
):
    return get_github_pull_request(
        owner,
        name,
        number,
    )


@router.post(
    "/repositories/{owner}/{name}/pulls/{number}/import",
    response_model=GitHubPullRequest,
    status_code=201,
)
def import_github_pull_request_endpoint(
    owner: str,
    name: str,
    number: int,
    db: Session = Depends(get_db),
):
    """Import a GitHub pull request and persist it associated with the imported repository.
    Returns the persisted pull request representation (Pydantic model mirrors GitHubPullRequest for now).
    """
    pr = import_github_pull_request(db, owner, name, number)

    return pr

