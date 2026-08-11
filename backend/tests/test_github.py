from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_get_github_repository():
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