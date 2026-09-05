from tests.factories import create_analysis_run, create_finding, create_synced_pull_request


def _finding(db_session, **overrides):
    pull_request = create_synced_pull_request(db_session)
    analysis_run = create_analysis_run(db_session, pull_request, status="completed")
    return create_finding(db_session, analysis_run, **overrides)


def test_update_finding_status_endpoint_returns_updated_finding(client, db_session):
    finding = _finding(db_session, status="open")

    response = client.patch(f"/api/v1/findings/{finding.id}", json={"status": "resolved"})

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == finding.id
    assert data["status"] == "resolved"


def test_update_finding_status_endpoint_404_for_missing_finding(client):
    response = client.patch("/api/v1/findings/999999", json={"status": "resolved"})

    assert response.status_code == 404


def test_update_finding_status_endpoint_422_for_invalid_status(client, db_session):
    finding = _finding(db_session, status="open")

    response = client.patch(f"/api/v1/findings/{finding.id}", json={"status": "archived"})

    assert response.status_code == 422
