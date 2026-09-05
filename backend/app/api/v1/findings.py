from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.finding import FindingResponse, FindingUpdate
from app.services.errors import FindingNotFoundError, PullRequestNotFoundError
from app.services.finding_service import list_findings_for_latest_analysis, update_finding_status

router = APIRouter(tags=["findings"])


@router.get("/pulls/{pull_request_id}/findings", response_model=list[FindingResponse])
def list_pull_findings_endpoint(
    pull_request_id: int,
    db: Session = Depends(get_db),
) -> list[FindingResponse]:
    try:
        return list_findings_for_latest_analysis(db, pull_request_id)
    except PullRequestNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.patch("/findings/{finding_id}", response_model=FindingResponse)
def update_finding_status_endpoint(
    finding_id: int,
    payload: FindingUpdate,
    db: Session = Depends(get_db),
) -> FindingResponse:
    try:
        return update_finding_status(db, finding_id, payload.status)
    except FindingNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
