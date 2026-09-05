import pytest

from app.services.errors import FindingNotFoundError
from app.services.finding_service import update_finding_status
from tests.factories import create_analysis_run, create_finding, create_synced_pull_request


def _finding(db_session, **overrides):
    pull_request = create_synced_pull_request(db_session)
    analysis_run = create_analysis_run(db_session, pull_request, status="completed")
    return create_finding(db_session, analysis_run, **overrides)


def test_update_finding_status_updates_and_persists(db_session):
    finding = _finding(db_session, status="open")

    updated = update_finding_status(db_session, finding.id, "resolved")

    assert updated.id == finding.id
    assert updated.status == "resolved"

    db_session.refresh(finding)
    assert finding.status == "resolved"


def test_update_finding_status_allows_reopening(db_session):
    finding = _finding(db_session, status="dismissed")

    updated = update_finding_status(db_session, finding.id, "open")

    assert updated.status == "open"


def test_update_finding_status_raises_for_missing_finding(db_session):
    with pytest.raises(FindingNotFoundError):
        update_finding_status(db_session, 999999, "resolved")
