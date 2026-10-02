from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.analysis_run import AnalysisComparisonResponse, AnalysisContext, AnalysisRunResponse
from app.schemas.github_review import GitHubReviewPublishResponse
from app.services.analysis_preparation_service import get_analysis_context
from app.services.analysis_service import (
    compare_analysis_runs,
    create_analysis_run,
    get_analysis_run_or_raise,
    list_analysis_runs_for_pull_request,
)
from app.services.errors import (
    AnalysisNotFoundError,
    AnalysisPreparationError,
    AnalysisRunMismatchError,
    AnalysisRunNotCompletedError,
    DatabaseOperationError,
    DuplicateActiveAnalysisRunError,
    GitHubMalformedResponseError,
    GitHubNotFoundError,
    GitHubRateLimitError,
    GitHubReviewAlreadyPublishedError,
    GitHubSyncError,
    GitHubUnauthorizedError,
    GitHubValidationError,
    InsufficientCreditsError,
    PullRequestChangedSinceAnalysisError,
    PullRequestNotFoundError,
)
from app.services.github_review_service import publish_analysis_review

router = APIRouter(tags=["analysis"])


@router.post(
    "/pulls/{pull_request_id}/analysis",
    response_model=AnalysisRunResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_analysis_endpoint(
    pull_request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnalysisRunResponse:
    try:
        return create_analysis_run(db, pull_request_id, current_user.id)
    except InsufficientCreditsError as exc:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(exc)) from exc
    except PullRequestNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except DuplicateActiveAnalysisRunError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except AnalysisPreparationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)) from exc
    except DatabaseOperationError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc


@router.get("/pulls/{pull_request_id}/analysis", response_model=list[AnalysisRunResponse])
def list_pull_request_analysis_endpoint(
    pull_request_id: int,
    db: Session = Depends(get_db),
) -> list[AnalysisRunResponse]:
    try:
        return list_analysis_runs_for_pull_request(db, pull_request_id)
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


@router.get("/analysis/{analysis_id}/context", response_model=AnalysisContext)
def get_analysis_context_endpoint(
    analysis_id: int,
    db: Session = Depends(get_db),
) -> AnalysisContext:
    try:
        return get_analysis_context(db, analysis_id)
    except AnalysisNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except AnalysisPreparationError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.get("/analysis/{analysis_id}/compare/{baseline_id}", response_model=AnalysisComparisonResponse)
def compare_analysis_runs_endpoint(
    analysis_id: int,
    baseline_id: int,
    db: Session = Depends(get_db),
) -> AnalysisComparisonResponse:
    try:
        return compare_analysis_runs(db, analysis_id, baseline_id)
    except AnalysisNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except AnalysisRunMismatchError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except AnalysisRunNotCompletedError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.post("/analysis/{analysis_id}/publish", response_model=GitHubReviewPublishResponse)
def publish_analysis_review_endpoint(
    analysis_id: int,
    db: Session = Depends(get_db),
) -> GitHubReviewPublishResponse:
    try:
        return publish_analysis_review(db, analysis_id)
    except AnalysisNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except PullRequestNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except GitHubNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except AnalysisRunNotCompletedError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except GitHubReviewAlreadyPublishedError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except PullRequestChangedSinceAnalysisError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except AnalysisPreparationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)) from exc
    except GitHubUnauthorizedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    except GitHubRateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except (GitHubMalformedResponseError, GitHubValidationError, GitHubSyncError) as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
