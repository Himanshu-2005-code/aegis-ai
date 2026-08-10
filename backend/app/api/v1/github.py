from fastapi import APIRouter

from app.integrations.github.schemas import GitHubRepository
from app.services.github import get_github_repository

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