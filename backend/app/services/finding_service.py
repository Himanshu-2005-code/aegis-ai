from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.finding import Finding
from app.services.analysis_service import get_latest_analysis_for_pull_request
from app.services.pull_request_service import get_pull_request_by_id_or_raise


def list_findings_for_latest_analysis(db: Session, pull_request_id: int) -> list[Finding]:
    get_pull_request_by_id_or_raise(db, pull_request_id)
    analysis_run = get_latest_analysis_for_pull_request(db, pull_request_id)
    if analysis_run is None:
        return []

    statement = (
        select(Finding)
        .where(Finding.analysis_run_id == analysis_run.id)
        .order_by(Finding.id.asc())
    )
    return list(db.scalars(statement).all())
