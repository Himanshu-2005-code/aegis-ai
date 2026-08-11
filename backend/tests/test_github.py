from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)

def test_get_github_repository(client):
    response = client.get(
        "/api/v1/github/repositories/psf/requests",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == 1362490
    assert data["name"] == "requests"
    assert data["full_name"] == "psf/requests"
    assert data["owner"] == "psf"
    assert data["html_url"] == "https://github.com/psf/requests"


def test_import_github_repository(client):
    response = client.post(
        "/api/v1/github/repositories/psf/requests/import",
    )

    assert response.status_code == 201

    data = response.json()

    assert data["github_id"] == 1362490
    assert data["owner"] == "psf"
    assert data["name"] == "requests"
    assert data["url"] == "https://github.com/psf/requests"
    assert "id" in data
    assert "created_at" in data


def test_import_github_repository():
    response = client.post(
        "/api/v1/github/repositories/psf/requests/import",
    )

    assert response.status_code == 201

    data = response.json()

    assert data["github_id"] == 1362490
    assert data["owner"] == "psf"
    assert data["name"] == "requests"
    assert data["url"] == "https://github.com/psf/requests"
    assert "id" in data
    assert "created_at" in data