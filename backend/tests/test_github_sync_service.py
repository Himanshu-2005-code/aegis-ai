from datetime import datetime, timezone

import pytest
from sqlalchemy import select

from app.integrations.github.client import (
    GitHubClientError,
    GitHubMalformedResponseError as ClientMalformedResponseError,
    GitHubRateLimitError as ClientRateLimitError,
    GitHubRepositoryNotFoundError,
    GitHubUnauthorizedError as ClientUnauthorizedError,
)
from app.integrations.github.schemas import GitHubChangedFile, GitHubPullRequest, GitHubRepository
from app.models.changed_file import ChangedFile
from app.models.pull_request import PullRequest
from app.models.repository import Repository
from app.services import github_sync_service
from app.services.errors import (
    DatabaseOperationError,
    GitHubMalformedResponseError,
    GitHubNotFoundError,
    GitHubRateLimitError,
    GitHubSyncError,
    GitHubUnauthorizedError,
    RepositoryNotFoundError,
)
from app.services.github_sync_service import synchronize_repository
from tests.factories import FakeGitHubClient, create_changed_file, create_pull_request, create_repository

UTC_NOW = datetime(2024, 1, 1, tzinfo=timezone.utc)


def _github_repository(**overrides):
    defaults = dict(
        id=999, name="widgets", full_name="acme/widgets", owner="acme",
        html_url="https://github.com/acme/widgets", default_branch="develop", language="python",
    )
    defaults.update(overrides)
    return GitHubRepository(**defaults)


def _github_pull_request(**overrides):
    defaults = dict(
        number=1, title="Add feature", body="A description", state="open",
        html_url="https://github.com/acme/widgets/pull/1", user="octocat", sha="a" * 40,
        source_branch="feature", target_branch="main",
        changed_files=1, additions=3, deletions=0, created_at=UTC_NOW, updated_at=UTC_NOW,
    )
    defaults.update(overrides)
    return GitHubPullRequest(**defaults)


def _github_changed_file(**overrides):
    defaults = dict(filename="app.py", status="modified", additions=3, deletions=0, changes=3, sha="filesha1", patch="@@ -0,0 +1,3 @@\n+line\n")
    defaults.update(overrides)
    return GitHubChangedFile(**defaults)


def _patch_client(monkeypatch, fake_client):
    monkeypatch.setattr(github_sync_service, "GitHubClient", lambda: fake_client)


# --- create / update upserts -------------------------------------------------


def test_synchronize_repository_creates_new_pull_requests_and_files(db_session, monkeypatch):
    repository = create_repository(db_session, owner="acme", name="widgets")
    fake_client = FakeGitHubClient(
        repository=_github_repository(),
        pull_requests=[_github_pull_request()],
        files_by_number={1: [_github_changed_file()]},
    )
    _patch_client(monkeypatch, fake_client)

    response = synchronize_repository(db_session, repository.id)

    assert response.pull_requests_synced == 1
    assert response.files_synced == 1
    assert response.status == "completed"
    assert fake_client.closed is True

    db_session.refresh(repository)
    assert repository.github_id == 999
    assert repository.full_name == "acme/widgets"
    assert repository.default_branch == "develop"
    assert repository.language == "python"

    pull_request = db_session.scalar(select(PullRequest).where(PullRequest.repository_id == repository.id))
    assert pull_request is not None
    assert pull_request.title == "Add feature"
    assert pull_request.head_sha == "a" * 40
    assert pull_request.github_url == "https://github.com/acme/widgets/pull/1"

    changed_file = db_session.scalar(select(ChangedFile).where(ChangedFile.pull_request_id == pull_request.id))
    assert changed_file is not None
    assert changed_file.filename == "app.py"
    assert changed_file.patch == "@@ -0,0 +1,3 @@\n+line\n"


def test_synchronize_repository_updates_existing_pull_request_and_file_in_place(db_session, monkeypatch):
    repository = create_repository(db_session, owner="acme", name="widgets")
    existing_pull_request = create_pull_request(db_session, repository, number=1, title="Old title")
    existing_changed_file = create_changed_file(
        db_session, existing_pull_request, filename="app.py", patch="@@ old patch @@", additions=1,
    )

    fake_client = FakeGitHubClient(
        repository=_github_repository(),
        pull_requests=[_github_pull_request(title="Updated title")],
        files_by_number={1: [_github_changed_file(patch="@@ -0,0 +5,1 @@\n+new line\n", additions=5)]},
    )
    _patch_client(monkeypatch, fake_client)

    response = synchronize_repository(db_session, repository.id)

    assert response.pull_requests_synced == 1
    assert response.files_synced == 1

    pull_requests = db_session.scalars(select(PullRequest).where(PullRequest.repository_id == repository.id)).all()
    assert len(pull_requests) == 1
    assert pull_requests[0].id == existing_pull_request.id
    assert pull_requests[0].title == "Updated title"

    changed_files = db_session.scalars(
        select(ChangedFile).where(ChangedFile.pull_request_id == existing_pull_request.id)
    ).all()
    assert len(changed_files) == 1
    assert changed_files[0].id == existing_changed_file.id
    assert changed_files[0].patch == "@@ -0,0 +5,1 @@\n+new line\n"
    assert changed_files[0].additions == 5


# --- transaction rollback -------------------------------------------------------


def test_synchronize_repository_rolls_back_entirely_on_db_failure(db_session, monkeypatch):
    repository = create_repository(db_session, owner="acme", name="widgets", language="original-language")
    oversized_title = "x" * 2000  # PullRequest.title is String(1024); a real DB-level failure.
    fake_client = FakeGitHubClient(
        repository=_github_repository(language="python"),
        pull_requests=[_github_pull_request(number=1, title="Valid PR"), _github_pull_request(number=2, title=oversized_title)],
        files_by_number={1: [], 2: []},
    )
    _patch_client(monkeypatch, fake_client)

    with pytest.raises(DatabaseOperationError):
        synchronize_repository(db_session, repository.id)

    db_session.refresh(repository)
    assert repository.language == "original-language"  # _apply_repository's changes were rolled back too

    pull_requests = db_session.scalars(select(PullRequest).where(PullRequest.repository_id == repository.id)).all()
    assert pull_requests == []  # not even the first, successfully-processed PR was kept


# --- GitHub error mapping --------------------------------------------------------


@pytest.mark.parametrize(
    "client_error,expected_error",
    [
        (GitHubRepositoryNotFoundError("not found"), GitHubNotFoundError),
        (ClientUnauthorizedError("denied"), GitHubUnauthorizedError),
        (ClientRateLimitError("rate limited"), GitHubRateLimitError),
        (ClientMalformedResponseError("bad shape"), GitHubMalformedResponseError),
        (GitHubClientError("generic failure"), GitHubSyncError),
    ],
)
def test_synchronize_repository_maps_github_client_errors(db_session, monkeypatch, client_error, expected_error):
    repository = create_repository(db_session, owner="acme", name="widgets")
    fake_client = FakeGitHubClient(repository_error=client_error)
    _patch_client(monkeypatch, fake_client)

    with pytest.raises(expected_error):
        synchronize_repository(db_session, repository.id)

    assert fake_client.closed is True


# --- guard clauses ---------------------------------------------------------------


def test_synchronize_repository_404_for_missing_repository(db_session):
    with pytest.raises(RepositoryNotFoundError):
        synchronize_repository(db_session, 999999)


def test_synchronize_repository_rejects_invalid_owner_identity(db_session, monkeypatch):
    repository = create_repository(db_session, owner="acme/nested", name="widgets")

    def _unexpected_client():
        raise AssertionError("GitHubClient should not be constructed for an invalid owner/name identity")

    monkeypatch.setattr(github_sync_service, "GitHubClient", _unexpected_client)

    with pytest.raises(GitHubSyncError):
        synchronize_repository(db_session, repository.id)
