from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_create_pull_request(client):
    # Create a repository first
    response = client.post(
        "/api/v1/repositories",
        json={
            "github_id": 123456789,
            "owner": "test-owner",
            "name": "test-repo-pr",
            "url": "https://github.com/test-owner/test-repo-pr",
        },
    )

    assert response.status_code == 201
    repo = response.json()

    pr_payload = {
        "repository_id": repo["id"],
        "number": 1,
        "title": "Test PR",
        "body": "Test PR body",
        "state": "open",
        "html_url": "https://github.com/test-owner/test-repo-pr/pull/1",
        "user": "tester",
    }

    response = client.post(f"/api/v1/repositories/{repo['id']}/pulls", json=pr_payload)

    assert response.status_code == 201
    data = response.json()

    assert data["repository_id"] == repo["id"]
    assert data["number"] == 1
    assert data["title"] == "Test PR"
    assert "id" in data
    assert "created_at" in data


def test_import_github_pull_request(client):
    # Import a real PR from GitHub (public). Using psf/requests PR #1 which should exist.
    response = client.post("/api/v1/github/repositories/psf/requests/pulls/1/import")

    # Some public repos may not have PR #1; make the test resilient.
    if response.status_code == 404:
        import pytest

        pytest.skip("GitHub pull request not found for test; skipping external import test")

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
