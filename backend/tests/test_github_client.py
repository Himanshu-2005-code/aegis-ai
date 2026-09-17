import httpx

from app.integrations.github.client import GitHubClient

_PULL_REQUEST_PAYLOAD = {
    "number": 1,
    "title": "Example PR",
    "body": None,
    "state": "open",
    "html_url": "https://github.com/octo/example/pull/1",
    "user": {"login": "octocat"},
    "head": {"sha": "abc123", "ref": "feature-branch"},
    "base": {"ref": "main"},
    "changed_files": 1,
    "additions": 1,
    "deletions": 0,
    "created_at": None,
    "updated_at": None,
}


def _client_with_transport(handler) -> GitHubClient:
    client = GitHubClient()
    client.client = httpx.Client(
        base_url=GitHubClient.BASE_URL,
        transport=httpx.MockTransport(handler),
    )
    return client


def test_get_pull_requests_only_requests_open_pull_requests():
    # Regression test: this endpoint previously requested state=all, which
    # paginates through a repository's entire PR history. On a large, active
    # repository that's thousands of GitHub API calls for one sync - enough
    # to exhaust even an authenticated rate limit. Aegis reviews active pull
    # requests, so this must stay scoped to state=open.
    requested_states = []

    def handler(request: httpx.Request) -> httpx.Response:
        requested_states.append(request.url.params.get("state"))
        return httpx.Response(200, json=[_PULL_REQUEST_PAYLOAD])

    client = _client_with_transport(handler)
    try:
        pull_requests = client.get_pull_requests("octo", "example")
    finally:
        client.close()

    assert requested_states == ["open"]
    assert len(pull_requests) == 1
    assert pull_requests[0].number == 1
