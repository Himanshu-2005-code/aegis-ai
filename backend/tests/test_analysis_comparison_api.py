from tests.factories import create_analysis_run, create_finding, create_pull_request, create_repository


def _repository_and_pull_request(db_session, **repository_overrides):
    repository = create_repository(db_session, **repository_overrides)
    return create_pull_request(db_session, repository)


def test_compare_analysis_runs_endpoint_returns_diff(client, db_session):
    pull_request = _repository_and_pull_request(db_session)
    baseline_run = create_analysis_run(db_session, pull_request, status="completed")
    current_run = create_analysis_run(db_session, pull_request, status="completed")

    create_finding(db_session, baseline_run, rule_id="TODO_ADDED", file_path="app.py", line_number=1)
    new_finding = create_finding(db_session, current_run, rule_id="MISSING_TESTS", file_path="other.py", line_number=None)

    response = client.get(f"/api/v1/analysis/{current_run.id}/compare/{baseline_run.id}")

    assert response.status_code == 200
    data = response.json()
    assert data["baseline_analysis_id"] == baseline_run.id
    assert data["current_analysis_id"] == current_run.id
    assert [f["id"] for f in data["new_findings"]] == [new_finding.id]
    assert len(data["resolved_findings"]) == 1
    assert data["persisted_findings"] == []


def test_compare_analysis_runs_endpoint_404_for_missing_run(client, db_session):
    pull_request = _repository_and_pull_request(db_session)
    run = create_analysis_run(db_session, pull_request, status="completed")

    response = client.get(f"/api/v1/analysis/{run.id}/compare/999999")

    assert response.status_code == 404


def test_compare_analysis_runs_endpoint_409_for_mismatched_pull_requests(client, db_session):
    pull_request_a = _repository_and_pull_request(db_session, github_id=201, name="repo-a")
    pull_request_b = _repository_and_pull_request(db_session, github_id=202, name="repo-b")
    run_a = create_analysis_run(db_session, pull_request_a, status="completed")
    run_b = create_analysis_run(db_session, pull_request_b, status="completed")

    response = client.get(f"/api/v1/analysis/{run_a.id}/compare/{run_b.id}")

    assert response.status_code == 409


def test_compare_analysis_runs_endpoint_409_for_incomplete_run(client, db_session):
    pull_request = _repository_and_pull_request(db_session)
    completed_run = create_analysis_run(db_session, pull_request, status="completed")
    running_run = create_analysis_run(db_session, pull_request, status="running")

    response = client.get(f"/api/v1/analysis/{running_run.id}/compare/{completed_run.id}")

    assert response.status_code == 409
