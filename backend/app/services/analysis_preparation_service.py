from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload

from app.models.analysis_run import AnalysisRun
from app.models.changed_file import ChangedFile
from app.models.pull_request import PullRequest
from app.schemas.analysis_run import (
    AnalysisContext,
    AnalysisContextChangedFile,
    AnalysisContextDiffSummary,
    AnalysisContextPullRequest,
    AnalysisContextRepository,
)
from app.services.errors import (
    AnalysisPreparationError,
    DuplicateActiveAnalysisRunError,
    DatabaseOperationError,
    MalformedAnalysisDataError,
    MissingChangedFilesError,
    MissingPatchError,
    PullRequestNotFoundError,
    UnsynchronizedPullRequestError,
)
from app.services.rule_engine import run_deterministic_rule_engine
from app.services.ai_review_service import (
    get_configured_provider,
    get_provider_metadata,
    review_with_ai,
    to_persisted_findings,
)


def prepare_analysis_run(db: Session, pull_request_id: int) -> AnalysisRun:
    pull_request = _load_pull_request(db, pull_request_id)
    _ensure_no_active_run(db, pull_request_id)

    analysis_run = AnalysisRun(pull_request_id=pull_request_id, status="queued")
    db.add(analysis_run)
    db.flush()

    try:
        analysis_run.status = "running"
        analysis_run.started_at = datetime.now(timezone.utc)
        context = build_analysis_context(db, analysis_run.id, pull_request)
        analysis_run.analyzed_head_sha = pull_request.head_sha
        findings = run_deterministic_rule_engine(db, analysis_run, context)
        ai_status = "skipped"
        ai_metadata = None
        try:
            provider = get_configured_provider()
            if provider is None:
                ai_status = "skipped"
            else:
                ai_metadata = get_provider_metadata(provider)
                ai_findings = to_persisted_findings(
                    analysis_run.id,
                    review_with_ai(context, provider=provider),
                )
                existing_keys = {
                    (item.rule_id, item.file_path, item.line_number) for item in findings
                }
                unique_ai_findings = []
                for finding in ai_findings:
                    key = (finding.rule_id, finding.file_path, finding.line_number)
                    if key not in existing_keys:
                        unique_ai_findings.append(finding)
                        existing_keys.add(key)
                if unique_ai_findings:
                    with db.begin_nested():
                        db.add_all(unique_ai_findings)
                        db.flush()
                    findings.extend(unique_ai_findings)
                    ai_status = "completed"
                else:
                    ai_status = "completed_no_findings"
        except Exception:
            ai_status = "unavailable"
        severity_counts = {"low": 0, "medium": 0, "high": 0, "critical": 0, "info": 0}
        for finding in findings:
            severity_counts.setdefault(finding.severity.lower(), 0)
            severity_counts[finding.severity.lower()] += 1

        added_lines = sum(item.additions for item in context.changed_files)
        analysis_run.summary = {
            **context.diff_summary.model_dump(),
            "files_analyzed": len(context.changed_files),
            "added_lines": added_lines,
            "finding_count": len(findings),
            "severity_counts": severity_counts,
            "ai_status": ai_status,
        }
        if ai_metadata is not None:
            analysis_run.summary["ai"] = {
                **ai_metadata,
                "status": ai_status,
            }
        analysis_run.status = "completed"
        analysis_run.completed_at = datetime.now(timezone.utc)
        db.commit()
    except AnalysisPreparationError as exc:
        analysis_run.status = "failed"
        analysis_run.error_message = str(exc)
        analysis_run.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        raise DatabaseOperationError("Unable to persist analysis preparation state") from exc
    except Exception as exc:  # pragma: no cover - safety net for deterministic rule failures
        db.rollback()
        analysis_run.status = "failed"
        analysis_run.error_message = str(exc)
        analysis_run.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise AnalysisPreparationError("Deterministic analysis failed") from exc

    db.refresh(analysis_run)
    return analysis_run


def get_analysis_context(db: Session, analysis_id: int) -> AnalysisContext:
    analysis_run = db.get(AnalysisRun, analysis_id)
    if analysis_run is None:
        from app.services.errors import AnalysisNotFoundError
        raise AnalysisNotFoundError("Analysis not found")
    if analysis_run.status != "completed":
        raise AnalysisPreparationError("Analysis preparation has not completed")
    pull_request = _load_pull_request(db, analysis_run.pull_request_id)
    return build_analysis_context(db, analysis_run.id, pull_request)


def build_analysis_context(db: Session, analysis_id: int, pull_request: PullRequest) -> AnalysisContext:
    repository = pull_request.repository
    if repository is None or repository.github_id is None or not repository.updated_at:
        raise UnsynchronizedPullRequestError("Pull request repository has not been synchronized with GitHub")
    if pull_request.github_url is None or pull_request.github_updated_at is None:
        raise UnsynchronizedPullRequestError("Pull request has not been synchronized with GitHub")

    changed_files = list(db.scalars(
        select(ChangedFile).where(ChangedFile.pull_request_id == pull_request.id).order_by(ChangedFile.filename)
    ).all())
    if not changed_files:
        raise MissingChangedFilesError("Pull request has no synchronized changed files")
    if any(not changed_file.patch for changed_file in changed_files):
        raise MissingPatchError("One or more synchronized changed files are missing a patch")
    if any(not changed_file.filename or not changed_file.status for changed_file in changed_files):
        raise MalformedAnalysisDataError("Synchronized changed-file data is malformed")

    context_files = [
        AnalysisContextChangedFile(
            filename=changed_file.filename,
            previous_filename=changed_file.previous_filename,
            status=changed_file.status,
            additions=changed_file.additions,
            deletions=changed_file.deletions,
            changes=changed_file.changes,
            patch=changed_file.patch,
            github_file_sha=changed_file.github_file_sha,
        )
        for changed_file in changed_files
    ]
    return AnalysisContext(
        analysis_id=analysis_id,
        repository=AnalysisContextRepository(
            id=repository.id, github_id=repository.github_id, owner=repository.owner, name=repository.name,
            full_name=repository.full_name, url=repository.url, default_branch=repository.default_branch,
            language=repository.language,
        ),
        pull_request=AnalysisContextPullRequest(
            id=pull_request.id, number=pull_request.number, title=pull_request.title,
            body=pull_request.description, state=pull_request.state, author=pull_request.author,
            source_branch=pull_request.source_branch, target_branch=pull_request.target_branch,
            github_url=pull_request.github_url, additions=pull_request.additions, deletions=pull_request.deletions,
            changed_files=pull_request.changed_files, synchronized_at=pull_request.github_updated_at,
        ),
        changed_files=context_files,
        diff_summary=AnalysisContextDiffSummary(
            changed_file_count=len(context_files), files_with_patches=len(context_files), files_missing_patches=0,
            additions=sum(item.additions for item in context_files), deletions=sum(item.deletions for item in context_files),
        ),
    )


def _load_pull_request(db: Session, pull_request_id: int) -> PullRequest:
    pull_request = db.scalar(select(PullRequest).options(joinedload(PullRequest.repository)).where(PullRequest.id == pull_request_id))
    if pull_request is None:
        raise PullRequestNotFoundError("Pull request not found")
    return pull_request


def _ensure_no_active_run(db: Session, pull_request_id: int) -> None:
    active_run = db.scalar(select(AnalysisRun).where(
        AnalysisRun.pull_request_id == pull_request_id,
        AnalysisRun.status.in_(("queued", "running")),
    ))
    if active_run is not None:
        raise DuplicateActiveAnalysisRunError("An active analysis preparation run already exists for this pull request")
