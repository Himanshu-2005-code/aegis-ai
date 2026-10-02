from app.integrations.github.client import GitHubUnauthorizedError as ClientUnauthorizedError
from app.integrations.github.schemas import GitHubPullRequest
from tests.factories import (
    TODO_PATCH,
    FakeGitHubClient,
    FakeProvider,
    create_analysis_run,
    create_authenticated_user,
    create_changed_file,
    create_pull_request,
    create_repository,
    create_synced_pull_request,
    no_ai_provider,
)

HEAD_SHA = "a" * 40


def _live_pull_request(sha=HEAD_SHA):
    return GitHubPullRequest(
        number=1, title="Add feature", body=None, state="open",
        html_url="https://github.com/acme/widgets/pull/1", user="octocat", sha=sha,
        source_branch="feature", target_branch="main",
        changed_files=1, additions=3, deletions=0,
    )


# --- POST /pulls/{pull_request_id}/analysis ----------------------------------


def test_create_analysis_endpoint_returns_completed_run(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 201
    data = response.json()
    assert data["pull_request_id"] == pull_request.id
    assert data["status"] == "completed"
    assert data["summary"]["finding_count"] == 1
    assert data["summary"]["ai_status"] == "skipped"


def test_create_analysis_endpoint_includes_ai_metadata_when_provider_succeeds(client, db_session, monkeypatch):
    create_authenticated_user(db_session, client)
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

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 201
    data = response.json()
    assert data["summary"]["finding_count"] == 2
    assert data["summary"]["ai_status"] == "completed"
    assert data["summary"]["ai"] == {
        "provider": "FakeProvider",
        "model": "unknown",
        "status": "completed",
    }


def test_create_analysis_endpoint_404_for_missing_pull_request(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)

    response = client.post("/api/v1/pulls/999999/analysis")

    assert response.status_code == 404


def test_create_analysis_endpoint_409_for_active_run(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    create_analysis_run(db_session, pull_request, status="running")

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 409


def test_create_analysis_endpoint_422_for_unsynchronized_pull_request(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    repository = create_repository(db_session, github_id=None)
    pull_request = create_pull_request(db_session, repository, synchronized=False)

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 422


def test_create_analysis_endpoint_401_when_not_logged_in(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 401


def test_create_analysis_endpoint_402_when_credits_are_insufficient(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client, credits_balance=5)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 402


def test_create_analysis_endpoint_deducts_credits_on_success(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    user = create_authenticated_user(db_session, client, credits_balance=100)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 201
    db_session.refresh(user)
    assert user.credits_balance == 90


def test_create_analysis_endpoint_refunds_credits_when_the_run_cannot_be_prepared(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    user = create_authenticated_user(db_session, client, credits_balance=100)
    repository = create_repository(db_session, github_id=None)
    pull_request = create_pull_request(db_session, repository, synchronized=False)

    response = client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 422
    db_session.refresh(user)
    assert user.credits_balance == 100


# --- GET /analysis/{analysis_id} ---------------------------------------------


def test_get_analysis_endpoint_returns_run(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    created = client.post(f"/api/v1/pulls/{pull_request.id}/analysis").json()

    response = client.get(f"/api/v1/analysis/{created['id']}")

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert response.json()["status"] == "completed"


def test_get_analysis_endpoint_404_for_missing_run(client):
    response = client.get("/api/v1/analysis/999999")

    assert response.status_code == 404


# --- GET /pulls/{pull_request_id}/analysis -----------------------------------


def test_list_pull_request_analysis_endpoint_orders_newest_first(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    first = client.post(f"/api/v1/pulls/{pull_request.id}/analysis").json()
    second = client.post(f"/api/v1/pulls/{pull_request.id}/analysis").json()

    response = client.get(f"/api/v1/pulls/{pull_request.id}/analysis")

    assert response.status_code == 200
    data = response.json()
    assert [run["id"] for run in data] == [second["id"], first["id"]]


def test_list_pull_request_analysis_endpoint_404_for_missing_pull_request(client):
    response = client.get("/api/v1/pulls/999999/analysis")

    assert response.status_code == 404


# --- GET /analysis/{analysis_id}/context -------------------------------------


def test_get_analysis_context_endpoint_returns_context(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    created = client.post(f"/api/v1/pulls/{pull_request.id}/analysis").json()

    response = client.get(f"/api/v1/analysis/{created['id']}/context")

    assert response.status_code == 200
    data = response.json()
    assert data["pull_request"]["id"] == pull_request.id
    assert [item["filename"] for item in data["changed_files"]] == ["app.py"]


def test_get_analysis_context_endpoint_409_when_run_not_completed(client, db_session):
    pull_request = create_synced_pull_request(db_session)
    analysis_run = create_analysis_run(db_session, pull_request, status="running")

    response = client.get(f"/api/v1/analysis/{analysis_run.id}/context")

    assert response.status_code == 409


def test_get_analysis_context_endpoint_404_for_missing_run(client):
    response = client.get("/api/v1/analysis/999999/context")

    assert response.status_code == 404


# --- GET /pulls/{pull_request_id}/findings -----------------------------------


def test_list_pull_findings_endpoint_returns_findings_for_latest_run(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    client.post(f"/api/v1/pulls/{pull_request.id}/analysis")

    response = client.get(f"/api/v1/pulls/{pull_request.id}/findings")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["rule_id"] == "TODO_ADDED"


def test_list_pull_findings_endpoint_returns_empty_before_any_analysis(client, db_session):
    pull_request = create_synced_pull_request(db_session)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)

    response = client.get(f"/api/v1/pulls/{pull_request.id}/findings")

    assert response.status_code == 200
    assert response.json() == []


def test_list_pull_findings_endpoint_404_for_missing_pull_request(client):
    response = client.get("/api/v1/pulls/999999/findings")

    assert response.status_code == 404


# --- POST /analysis/{analysis_id}/publish ------------------------------------


def test_publish_analysis_endpoint_returns_published_review(client, db_session, monkeypatch):
    no_ai_provider(monkeypatch)
    create_authenticated_user(db_session, client)
    pull_request = create_synced_pull_request(db_session, head_sha=HEAD_SHA)
    create_changed_file(db_session, pull_request, filename="app.py", patch=TODO_PATCH, additions=3)
    created = client.post(f"/api/v1/pulls/{pull_request.id}/analysis").json()

    fake_client = FakeGitHubClient(live_pull_request=_live_pull_request())
    monkeypatch.setattr("app.services.github_review_service.GitHubClient", lambda: fake_client)

    response = client.post(f"/api/v1/analysis/{created['id']}/publish")

    assert response.status_code == 200
    data = response.json()
    assert data["analysis_id"] == created["id"]
    assert data["status"] == "published"
    assert data["github_review_id"] == 555
    assert data["comments_published"] == 1
    assert len(fake_client.create_review_calls) == 1


def test_publish_analysis_endpoint_404_for_missing_analysis(client):
    response = client.post("/api/v1/analysis/999999/publish")

    assert response.status_code == 404


def test_publish_analysis_endpoint_409_for_incomplete_run(client, db_session):
    pull_request = create_synced_pull_request(db_session, head_sha=HEAD_SHA)
    analysis_run = create_analysis_run(db_session, pull_request, status="running")

    response = client.post(f"/api/v1/analysis/{analysis_run.id}/publish")

    assert response.status_code == 409


def test_publish_analysis_endpoint_409_for_already_published(client, db_session):
    pull_request = create_synced_pull_request(db_session, head_sha=HEAD_SHA)
    analysis_run = create_analysis_run(
        db_session, pull_request, status="completed", analyzed_head_sha=HEAD_SHA,
        github_review_status="published",
    )

    response = client.post(f"/api/v1/analysis/{analysis_run.id}/publish")

    assert response.status_code == 409


def test_publish_analysis_endpoint_403_for_github_auth_failure(client, db_session, monkeypatch):
    pull_request = create_synced_pull_request(db_session, head_sha=HEAD_SHA)
    analysis_run = create_analysis_run(
        db_session, pull_request, status="completed", analyzed_head_sha=HEAD_SHA,
    )
    fake_client = FakeGitHubClient(get_error=ClientUnauthorizedError("access denied"))
    monkeypatch.setattr("app.services.github_review_service.GitHubClient", lambda: fake_client)

    response = client.post(f"/api/v1/analysis/{analysis_run.id}/publish")

    assert response.status_code == 403
