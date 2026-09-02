from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.analysis_run import AnalysisRun
from app.services.analysis_preparation_service import prepare_analysis_run
from app.services.errors import AnalysisNotFoundError
from app.services.pull_request_service import get_pull_request_by_id_or_raise


def create_analysis_run(db: Session, pull_request_id: int) -> AnalysisRun:
    return prepare_analysis_run(db, pull_request_id)


def get_analysis_run_or_none(db: Session, analysis_id: int) -> AnalysisRun | None:
    statement = select(AnalysisRun).where(AnalysisRun.id == analysis_id)
    return db.scalar(statement)


def get_analysis_run_or_raise(db: Session, analysis_id: int) -> AnalysisRun:
    analysis_run = get_analysis_run_or_none(db, analysis_id)
    if analysis_run is None:
        raise AnalysisNotFoundError("Analysis not found")
    return analysis_run


def list_analysis_runs_for_pull_request(db: Session, pull_request_id: int) -> list[AnalysisRun]:
    get_pull_request_by_id_or_raise(db, pull_request_id)
    statement = (
        select(AnalysisRun)
        .where(AnalysisRun.pull_request_id == pull_request_id)
        .order_by(AnalysisRun.created_at.desc(), AnalysisRun.id.desc())
    )
    return list(db.scalars(statement).all())


def get_latest_analysis_for_pull_request(db: Session, pull_request_id: int) -> AnalysisRun | None:
    runs = list_analysis_runs_for_pull_request(db, pull_request_id)
    return runs[0] if runs else None
