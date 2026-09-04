import pytest
from sqlalchemy import select

from app.models.analysis_run import AnalysisRun
from app.models.finding import Finding
from app.services.analysis_preparation_service import prepare_analysis_run
from app.services.errors import (
    DuplicateActiveAnalysisRunError,
    MalformedAnalysisDataError,
    MissingChangedFilesError,
    MissingPatchError,
    UnsynchronizedPullRequestError,
)
from tests.factories import (
    TODO_PATCH,
    FakeProvider,
    create_analysis_run,
    create_changed_file,
    create_pull_request,
    create_repository,
    create_synced_pull_request,
    no_ai_provider,
)


# --- successful deterministic analysis --------------------------------------


def test_prepare_analysis_run_completes_with_deterministic_findings(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    analysis_run = prepare_analysis_run(db_session, pull_request.id)

    assert analysis_run.status == "completed"
    assert analysis_run.started_at is not None
    assert analysis_run.completed_at is not None
    assert analysis_run.summary["ai_status"] == "skipped"
    assert analysis_run.summary["finding_count"] == 1
    assert analysis_run.summary["files_analyzed"] == 1
    assert analysis_run.summary["added_lines"] == 3
    assert analysis_run.summary["severity_counts"]["low"] == 1

    findings = db_session.scalars(
        select(Finding).where(Finding.analysis_run_id == analysis_run.id)
    ).all()
    assert len(findings) == 1
    assert findings[0].rule_id == "TODO_ADDED"
    assert findings[0].line_number == 2


# --- AI configured and successful -------------------------------------------


def test_prepare_analysis_run_persists_ai_findings_when_provider_succeeds(db_session, monkeypatch):
    pull_request = create_synced_pull_request(db_session)
    changed_file = create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    raw = {
        "findings": [
            {
                "rule_id": "AI_BUG",
                "severity": "high",
                "title": "Potential overflow",
                "description": "Addition can overflow for very large inputs.",
                "file_path": changed_file.filename,
                "line_number": 3,
                "confidence": 0.9,
            }
        ]
    }
    monkeypatch.setattr(
        "app.services.analysis_preparation_service.get_configured_provider",
        lambda: FakeProvider(raw),
    )

    analysis_run = prepare_analysis_run(db_session, pull_request.id)

    assert analysis_run.status == "completed"
    assert analysis_run.summary["ai_status"] == "completed"
    assert analysis_run.summary["ai"]["status"] == "completed"
    assert analysis_run.summary["finding_count"] == 2

    findings = db_session.scalars(
        select(Finding).where(Finding.analysis_run_id == analysis_run.id)
    ).all()
    rule_ids = {finding.rule_id for finding in findings}
    assert rule_ids == {"TODO_ADDED", "AI_BUG"}


# --- AI unavailable/failing while deterministic analysis still completes ---


def test_prepare_analysis_run_completes_when_ai_provider_fails(db_session, monkeypatch):
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    monkeypatch.setattr(
        "app.services.analysis_preparation_service.get_configured_provider",
        lambda: FakeProvider(error=RuntimeError("provider exploded")),
    )

    analysis_run = prepare_analysis_run(db_session, pull_request.id)

    assert analysis_run.status == "completed"
    assert analysis_run.summary["ai_status"] == "unavailable"
    assert analysis_run.summary["ai"]["status"] == "unavailable"
    assert analysis_run.summary["finding_count"] == 1

    findings = db_session.scalars(
        select(Finding).where(Finding.analysis_run_id == analysis_run.id)
    ).all()
    assert len(findings) == 1
    assert findings[0].rule_id == "TODO_ADDED"


def test_prepare_analysis_run_rolls_back_ai_finding_on_db_level_failure(db_session, monkeypatch):
    """A DB-level failure while persisting AI findings (inside the
    db.begin_nested() savepoint) must not take the deterministic findings
    or the overall run down with it - it should degrade to ai_status
    "unavailable", exactly like a provider-side failure.
    """
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    # Finding.title is String(512); Postgres enforces that limit at INSERT time,
    # so an oversized title is a deterministic, local, DB-level failure - no
    # network access, no mocking of SQLAlchemy internals required.
    oversized_title = "x" * 600
    raw = {
        "findings": [
            {
                "rule_id": "AI_BUG",
                "severity": "high",
                "title": oversized_title,
                "description": "Triggers a real DB constraint violation on insert.",
                "file_path": "app.py",
                "line_number": 3,
                "confidence": 0.9,
            }
        ]
    }
    monkeypatch.setattr(
        "app.services.analysis_preparation_service.get_configured_provider",
        lambda: FakeProvider(raw),
    )

    analysis_run = prepare_analysis_run(db_session, pull_request.id)

    assert analysis_run.status == "completed"
    assert analysis_run.summary["ai_status"] == "unavailable"
    assert analysis_run.summary["ai"]["status"] == "unavailable"
    assert analysis_run.summary["finding_count"] == 1

    findings = db_session.scalars(
        select(Finding).where(Finding.analysis_run_id == analysis_run.id)
    ).all()
    assert len(findings) == 1
    assert findings[0].rule_id == "TODO_ADDED"
    assert not any(finding.rule_id == "AI_BUG" for finding in findings)


# --- unsynchronized repository / pull request --------------------------------


def test_prepare_analysis_run_rejects_when_repository_not_synchronized(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    repository = create_repository(db_session, github_id=None)
    # The pull request itself is otherwise fully synchronized.
    pull_request = create_pull_request(db_session, repository, synchronized=True)

    with pytest.raises(UnsynchronizedPullRequestError):
        prepare_analysis_run(db_session, pull_request.id)

    analysis_run = db_session.scalar(
        select(AnalysisRun).where(AnalysisRun.pull_request_id == pull_request.id)
    )
    assert analysis_run.status == "failed"
    assert analysis_run.error_message


def test_prepare_analysis_run_rejects_when_pull_request_not_synchronized(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    # The repository is fully synchronized; only the pull request is not.
    repository = create_repository(db_session)
    pull_request = create_pull_request(db_session, repository, synchronized=False)

    with pytest.raises(UnsynchronizedPullRequestError):
        prepare_analysis_run(db_session, pull_request.id)

    analysis_run = db_session.scalar(
        select(AnalysisRun).where(AnalysisRun.pull_request_id == pull_request.id)
    )
    assert analysis_run.status == "failed"
    assert analysis_run.error_message


# --- missing changed files ----------------------------------------------------


def test_prepare_analysis_run_rejects_missing_changed_files(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    pull_request = create_synced_pull_request(db_session)

    with pytest.raises(MissingChangedFilesError):
        prepare_analysis_run(db_session, pull_request.id)

    analysis_run = db_session.scalar(
        select(AnalysisRun).where(AnalysisRun.pull_request_id == pull_request.id)
    )
    assert analysis_run.status == "failed"


# --- missing patch -------------------------------------------------------------


def test_prepare_analysis_run_rejects_missing_patch(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, patch=None)

    with pytest.raises(MissingPatchError):
        prepare_analysis_run(db_session, pull_request.id)

    analysis_run = db_session.scalar(
        select(AnalysisRun).where(AnalysisRun.pull_request_id == pull_request.id)
    )
    assert analysis_run.status == "failed"


# --- malformed analysis data ---------------------------------------------------


def test_prepare_analysis_run_rejects_malformed_changed_file_data(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, status="")

    with pytest.raises(MalformedAnalysisDataError):
        prepare_analysis_run(db_session, pull_request.id)

    analysis_run = db_session.scalar(
        select(AnalysisRun).where(AnalysisRun.pull_request_id == pull_request.id)
    )
    assert analysis_run.status == "failed"


# --- concurrent queued/running analysis rejection -----------------------------


def test_prepare_analysis_run_rejects_concurrent_active_run(db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    create_analysis_run(db_session, pull_request, status="running")

    with pytest.raises(DuplicateActiveAnalysisRunError):
        prepare_analysis_run(db_session, pull_request.id)

    runs = db_session.scalars(
        select(AnalysisRun).where(AnalysisRun.pull_request_id == pull_request.id)
    ).all()
    assert len(runs) == 1
