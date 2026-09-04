


def test_create_repository(client):
    response = client.post(
        "/api/v1/repositories",
        json={
            "github_id": 987654329,
            "owner": "Himanshu-2005-code",
            "name": "test-repository-1",
            "full_name": "Himanshu-2005-code/test-repository-1",
            "url": "https://github.com/Himanshu-2005-code/test-repository-1",
            "default_branch": "main",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["github_id"] == 987654329
    assert data["owner"] == "Himanshu-2005-code"
    assert data["name"] == "test-repository-1"
    assert data["url"] == "https://github.com/Himanshu-2005-code/test-repository-1"
    assert "id" in data
    assert "created_at" in data

def test_list_repositories(client):
    create_response = client.post(
        "/api/v1/repositories",
        json={
            "github_id": 987654329,
            "owner": "Himanshu-2005-code",
            "name": "test-repository-1",
            "full_name": "Himanshu-2005-code/test-repository-1",
            "url": "https://github.com/Himanshu-2005-code/test-repository-1",
            "default_branch": "main",
        },
    )

    assert create_response.status_code == 201

    response = client.get("/api/v1/repositories")

    assert response.status_code == 200

    data = response.json()

    assert isinstance(data, list)
    assert len(data) == 1
    assert data[0]["github_id"] == 987654329