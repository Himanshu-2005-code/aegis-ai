from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.analysis_run import AnalysisRun
from app.models.finding import Finding
from app.schemas.analysis_run import AnalysisComparisonResponse
from app.services.analysis_preparation_service import prepare_analysis_run
from app.services.credit_service import ANALYSIS_RUN_COST, deduct_credits, refund_credits
from app.services.errors import (
    AnalysisNotFoundError,
    AnalysisPreparationError,
    AnalysisRunMismatchError,
    AnalysisRunNotCompletedError,
    DatabaseOperationError,
    DuplicateActiveAnalysisRunError,
    PullRequestNotFoundError,
)
from app.services.pull_request_service import get_pull_request_by_id_or_raise


def create_analysis_run(db: Session, pull_request_id: int, user_id: int) -> AnalysisRun:
    """Charges ANALYSIS_RUN_COST credits before preparing the run, and
    refunds them if preparation never actually completes (bad pull request
    id, an already-active run, or a hard preparation failure) - raises
    InsufficientCreditsError up front via deduct_credits if the balance
    can't cover it, so a run that can't be paid for never starts."""
    reference = f"pull_request:{pull_request_id}"
    deduct_credits(db, user_id, ANALYSIS_RUN_COST, reference=reference)
    try:
        return prepare_analysis_run(db, pull_request_id)
    except (
        PullRequestNotFoundError,
        DuplicateActiveAnalysisRunError,
        AnalysisPreparationError,
        DatabaseOperationError,
    ):
        refund_credits(db, user_id, ANALYSIS_RUN_COST, reference=reference)
        raise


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


def compare_analysis_runs(db: Session, analysis_id: int, baseline_id: int) -> AnalysisComparisonResponse:
    current_run = get_analysis_run_or_raise(db, analysis_id)
    baseline_run = get_analysis_run_or_raise(db, baseline_id)

    if current_run.pull_request_id != baseline_run.pull_request_id:
        raise AnalysisRunMismatchError("The two analysis runs do not belong to the same pull request")
    if current_run.status != "completed" or baseline_run.status != "completed":
        raise AnalysisRunNotCompletedError("Both analysis runs must be completed before they can be compared")

    current_findings = _findings_by_identity_key(db, current_run.id)
    baseline_findings = _findings_by_identity_key(db, baseline_run.id)

    new_keys = current_findings.keys() - baseline_findings.keys()
    resolved_keys = baseline_findings.keys() - current_findings.keys()
    persisted_keys = current_findings.keys() & baseline_findings.keys()

    return AnalysisComparisonResponse(
        baseline_analysis_id=baseline_run.id,
        current_analysis_id=current_run.id,
        new_findings=_sorted_by_id([current_findings[key] for key in new_keys]),
        resolved_findings=_sorted_by_id([baseline_findings[key] for key in resolved_keys]),
        persisted_findings=_sorted_by_id([current_findings[key] for key in persisted_keys]),
    )


def _findings_by_identity_key(db: Session, analysis_run_id: int) -> dict[tuple, Finding]:
    """Key findings by (rule_id, file_path, line_number) - the same identity
    used for intra-run deduplication elsewhere - so the same underlying
    issue can be recognized as "the same finding" across two different
    analysis runs, even though each run persists its own Finding rows.
    """
    findings = db.scalars(select(Finding).where(Finding.analysis_run_id == analysis_run_id)).all()
    return {(finding.rule_id, finding.file_path, finding.line_number): finding for finding in findings}


def _sorted_by_id(findings: list[Finding]) -> list[Finding]:
    return sorted(findings, key=lambda finding: finding.id)
