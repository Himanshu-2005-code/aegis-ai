from app.integrations.github.schemas import GitHubRepository
from app.services import github as github_service
from tests.factories import FakeGitHubClient


def _github_repository(**overrides):
    defaults = dict(
        id=1362490, name="requests", full_name="psf/requests", owner="psf",
        html_url="https://github.com/psf/requests", default_branch="main", language="Python",
    )
    defaults.update(overrides)
    return GitHubRepository(**defaults)


def _patch_client(monkeypatch, fake_client):
    monkeypatch.setattr(github_service, "GitHubClient", lambda: fake_client)


def test_get_github_repository(client, monkeypatch):
    _patch_client(monkeypatch, FakeGitHubClient(repository=_github_repository()))

    response = client.get("/api/v1/github/repositories/psf/requests")

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == 1362490
    assert data["name"] == "requests"
    assert data["full_name"] == "psf/requests"
    assert data["owner"] == "psf"
    assert data["html_url"] == "https://github.com/psf/requests"


def test_import_github_repository(client, monkeypatch):
    _patch_client(monkeypatch, FakeGitHubClient(repository=_github_repository()))

    response = client.post("/api/v1/github/repositories/psf/requests/import")

    assert response.status_code == 201

    data = response.json()

    assert data["github_id"] == 1362490
    assert data["owner"] == "psf"
    assert data["name"] == "requests"
    assert data["url"] == "https://github.com/psf/requests"
    assert "id" in data
    assert "created_at" in data
