import pytest

from app.services.analysis_service import compare_analysis_runs
from app.services.errors import (
    AnalysisNotFoundError,
    AnalysisRunMismatchError,
    AnalysisRunNotCompletedError,
)
from tests.factories import create_analysis_run, create_finding, create_pull_request, create_repository, create_synced_pull_request


def test_compare_analysis_runs_identifies_new_resolved_and_persisted_findings(db_session):
    pull_request = create_synced_pull_request(db_session)
    baseline_run = create_analysis_run(db_session, pull_request, status="completed")
    current_run = create_analysis_run(db_session, pull_request, status="completed")

    # Present in both runs under the same identity key -> persisted.
    create_finding(
        db_session, baseline_run, rule_id="TODO_ADDED", file_path="app.py", line_number=1, title="Old copy",
    )
    persisted_current = create_finding(
        db_session, current_run, rule_id="TODO_ADDED", file_path="app.py", line_number=1, title="New copy",
    )
    # Only in baseline -> resolved (fixed since then).
    resolved_finding = create_finding(
        db_session, baseline_run, rule_id="DEBUG_STATEMENT", file_path="app.py", line_number=5,
    )
    # Only in current -> new.
    new_finding = create_finding(
        db_session, current_run, rule_id="MISSING_TESTS", file_path="other.py", line_number=None,
    )

    result = compare_analysis_runs(db_session, current_run.id, baseline_run.id)

    assert result.baseline_analysis_id == baseline_run.id
    assert result.current_analysis_id == current_run.id

    assert [f.id for f in result.new_findings] == [new_finding.id]
    assert [f.id for f in result.resolved_findings] == [resolved_finding.id]
    # persisted_findings reports the CURRENT run's copy, not the baseline's.
    assert [f.id for f in result.persisted_findings] == [persisted_current.id]
    assert result.persisted_findings[0].title == "New copy"


def test_compare_analysis_runs_rejects_mismatched_pull_requests(db_session):
    repository_a = create_repository(db_session, name="widgets-a")
    repository_b = create_repository(db_session, github_id=112, name="widgets-b")
    pull_request_a = create_pull_request(db_session, repository_a)
    pull_request_b = create_pull_request(db_session, repository_b)
    run_a = create_analysis_run(db_session, pull_request_a, status="completed")
    run_b = create_analysis_run(db_session, pull_request_b, status="completed")

    with pytest.raises(AnalysisRunMismatchError):
        compare_analysis_runs(db_session, run_a.id, run_b.id)


def test_compare_analysis_runs_rejects_incomplete_runs(db_session):
    pull_request = create_synced_pull_request(db_session)
    completed_run = create_analysis_run(db_session, pull_request, status="completed")
    running_run = create_analysis_run(db_session, pull_request, status="running")

    with pytest.raises(AnalysisRunNotCompletedError):
        compare_analysis_runs(db_session, completed_run.id, running_run.id)


def test_compare_analysis_runs_404_for_missing_run(db_session):
    pull_request = create_synced_pull_request(db_session)
    completed_run = create_analysis_run(db_session, pull_request, status="completed")

    with pytest.raises(AnalysisNotFoundError):
        compare_analysis_runs(db_session, completed_run.id, 999999)
