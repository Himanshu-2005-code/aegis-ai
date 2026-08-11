from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.pull_request import (
    PullRequestCreate,
    PullRequestResponse,
)
from app.services.pull_request import (
    create_pull_request,
    get_pull_request_by_id,
    get_pull_requests_for_repository,
    get_pull_request_by_repo_and_number,
)

router = APIRouter(prefix="/repositories", tags=["pull_requests"])


@router.post("/{repository_id}/pulls", response_model=PullRequestResponse, status_code=status.HTTP_201_CREATED)
def create_pull_request_endpoint(repository_id: int, pr_data: PullRequestCreate, db: Session = Depends(get_db)):
    # ensure repository_id matches payload
    if pr_data.repository_id != repository_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="repository_id in path and body must match")

    pr = create_pull_request(db, pr_data)
    return pr


@router.get("/{repository_id}/pulls", response_model=list[PullRequestResponse])
def list_pull_requests_endpoint(repository_id: int, db: Session = Depends(get_db)):
    prs = get_pull_requests_for_repository(db, repository_id)
    return prs


@router.get("/{repository_id}/pulls/{number}", response_model=PullRequestResponse)
def get_pull_request_endpoint(repository_id: int, number: int, db: Session = Depends(get_db)):
    pr = get_pull_request_by_repo_and_number(db, repository_id, number)

    if pr is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pull request not found")

    return pr
