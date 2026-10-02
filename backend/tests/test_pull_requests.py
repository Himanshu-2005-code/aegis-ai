from datetime import datetime, timezone

from app.integrations.github.schemas import GitHubChangedFile, GitHubPullRequest, GitHubRepository
from app.services import github as github_service
from tests.factories import FakeGitHubClient, create_authenticated_user


def _github_repository(**overrides):
    defaults = dict(
        id=1362490, name="requests", full_name="psf/requests", owner="psf",
        html_url="https://github.com/psf/requests", default_branch="main", language="Python",
    )
    defaults.update(overrides)
    return GitHubRepository(**defaults)


def _github_pull_request(**overrides):
    defaults = dict(
        number=1, title="Test PR", body=None, state="open",
        html_url="https://github.com/psf/requests/pull/1", user="octocat", sha="a" * 40,
        source_branch="feature", target_branch="main",
        changed_files=1, additions=3, deletions=0, created_at=None, updated_at=None,
    )
    defaults.update(overrides)
    return GitHubPullRequest(**defaults)


def test_create_pull_request(client):
    # Create a repository first
    response = client.post(
        "/api/v1/repositories",
        json={
            "github_id": 123456789,
            "owner": "test-owner",
            "name": "test-repo-pr",
            "full_name": "test-owner/test-repo-pr",
            "url": "https://github.com/test-owner/test-repo-pr",
            "default_branch": "main",
        },
    )

    assert response.status_code == 201
    repo = response.json()

    pr_payload = {
        "repository_id": repo["id"],
        "number": 1,
        "title": "Test PR",
        "description": "Test PR body",
        "state": "open",
        "author": "tester",
        "source_branch": "feature",
        "target_branch": "main",
    }

    response = client.post(f"/api/v1/repositories/{repo['id']}/pulls", json=pr_payload)

    assert response.status_code == 201
    data = response.json()

    assert data["repository_id"] == repo["id"]
    assert data["number"] == 1
    assert data["title"] == "Test PR"
    assert "id" in data
    assert "created_at" in data


def test_import_github_pull_request(client, monkeypatch):
    fake_client = FakeGitHubClient(repository=_github_repository(), live_pull_request=_github_pull_request())
    monkeypatch.setattr(github_service, "GitHubClient", lambda: fake_client)

    response = client.post("/api/v1/github/repositories/psf/requests/pulls/1/import")

    assert response.status_code == 201

    data = response.json()

    assert data["number"] == 1
    assert "id" in data
    assert "repository_id" in data
    assert "created_at" in data

    # Ensure the repository's PRs endpoint lists at least one
    repo_id = data["repository_id"]
    list_resp = client.get(f"/api/v1/repositories/{repo_id}/pulls")
    assert list_resp.status_code == 200
    prs = list_resp.json()
    assert isinstance(prs, list)
    assert any(p["number"] == 1 for p in prs)


def test_import_closed_github_pull_request_is_ready_for_analysis(client, db_session, monkeypatch):
    # Repository sync only covers open PRs, so importing by number is the only
    # way in for a merged one - it must store everything analysis needs.
    create_authenticated_user(db_session, client)
    now = datetime(2026, 1, 1, tzinfo=timezone.utc)
    fake_client = FakeGitHubClient(
        repository=_github_repository(),
        live_pull_request=_github_pull_request(state="closed", created_at=now, updated_at=now),
        files_by_number={
            1: [
                GitHubChangedFile(
                    filename="app.py", status="modified", additions=3, deletions=0, changes=3,
                    patch="@@ -0,0 +1,3 @@\n+line\n",
                )
            ]
        },
    )
    monkeypatch.setattr(github_service, "GitHubClient", lambda: fake_client)

    response = client.post("/api/v1/github/repositories/psf/requests/pulls/1/import")

    assert response.status_code == 201
    data = response.json()
    assert data["state"] == "closed"
    assert data["github_url"] == "https://github.com/psf/requests/pull/1"
    assert fake_client.closed

    diff = client.get(f"/api/v1/pulls/{data['id']}/diff")
    assert diff.status_code == 200
    assert [f["filename"] for f in diff.json()["files"]] == ["app.py"]

    analysis = client.post(f"/api/v1/pulls/{data['id']}/analysis")
    assert analysis.status_code == 201
