from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.analysis_run import AnalysisRunResponse
from app.services.analysis_service import create_analysis_run, get_analysis_run_or_raise
from app.services.errors import AnalysisNotFoundError, PullRequestNotFoundError

router = APIRouter(tags=["analysis"])


@router.post(
    "/pulls/{pull_request_id}/analysis",
    response_model=AnalysisRunResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_analysis_endpoint(
    pull_request_id: int,
    db: Session = Depends(get_db),
) -> AnalysisRunResponse:
    try:
        return create_analysis_run(db, pull_request_id)
    except PullRequestNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/analysis/{analysis_id}", response_model=AnalysisRunResponse)
def get_analysis_endpoint(
    analysis_id: int,
    db: Session = Depends(get_db),
) -> AnalysisRunResponse:
    try:
        return get_analysis_run_or_raise(db, analysis_id)
    except AnalysisNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
