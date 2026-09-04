import pytest
from sqlalchemy import select

from app.integrations.github.client import (
    GitHubRateLimitError as ClientRateLimitError,
    GitHubUnauthorizedError as ClientUnauthorizedError,
    GitHubValidationError as ClientValidationError,
)
from app.integrations.github.schemas import GitHubPullRequest
from app.models.analysis_run import AnalysisRun
from app.services import github_review_service
from app.services.errors import (
    AnalysisRunNotCompletedError,
    GitHubRateLimitError,
    GitHubReviewAlreadyPublishedError,
    GitHubUnauthorizedError,
    GitHubValidationError,
    PullRequestChangedSinceAnalysisError,
    UnsynchronizedPullRequestError,
)
from app.services.github_review_service import publish_analysis_review
from tests.factories import (
    create_analysis_run,
    create_finding,
    create_pull_request,
    create_repository,
    create_synced_pull_request,
)

HEAD_SHA = "a" * 40


class FakeGitHubClient:
    def __init__(self, *, live_pull_request=None, get_error=None, review_result=None, review_error=None):
        self._live_pull_request = live_pull_request
        self._get_error = get_error
        self._review_result = review_result
        self._review_error = review_error
        self.create_review_calls = []
        self.closed = False

    def get_pull_request(self, owner, name, number):
        if self._get_error is not None:
            raise self._get_error
        return self._live_pull_request

    def create_review(self, owner, name, number, commit_id, body, comments):
        self.create_review_calls.append(
            {"owner": owner, "name": name, "number": number, "commit_id": commit_id, "body": body, "comments": comments}
        )
        if self._review_error is not None:
            raise self._review_error
        return self._review_result or {"id": 555}

    def close(self):
        self.closed = True


def _live_pull_request(sha=HEAD_SHA):
    return GitHubPullRequest(
        number=1, title="Add feature", body=None, state="open",
        html_url="https://github.com/acme/widgets/pull/1", user="octocat", sha=sha,
        source_branch="feature", target_branch="main",
        changed_files=1, additions=3, deletions=0,
    )


def _completed_run(db_session, *, analyzed_head_sha=HEAD_SHA, pull_request_head_sha=HEAD_SHA):
    pull_request = create_synced_pull_request(db_session, head_sha=pull_request_head_sha)
    return pull_request, create_analysis_run(
        db_session, pull_request, status="completed", analyzed_head_sha=analyzed_head_sha
    )


def _patch_client(monkeypatch, fake_client):
    monkeypatch.setattr(github_review_service, "GitHubClient", lambda: fake_client)


# --- success paths -------------------------------------------------------------


def test_publish_builds_inline_and_general_comments_and_marks_published(db_session, monkeypatch):
    pull_request, analysis_run = _completed_run(db_session)
    create_finding(
        db_session, analysis_run,
        rule_id="AI_BUG", severity="high", title="Off-by-one", description="Loop bound looks wrong.",
        file_path="app.py", line_number=3, confidence=0.9,
    )
    create_finding(
        db_session, analysis_run,
        rule_id="MISSING_TESTS", severity="medium", title="No tests changed",
        description="Source changed without matching tests.", file_path=None, line_number=None, confidence=0.65,
    )
    fake_client = FakeGitHubClient(live_pull_request=_live_pull_request())
    _patch_client(monkeypatch, fake_client)

    response = publish_analysis_review(db_session, analysis_run.id)

    assert response.status == "published"
    assert response.github_review_id == 555
    assert response.comments_published == 1
    assert response.findings_skipped == 1
    assert response.published_at is not None

    assert fake_client.closed is True
    assert len(fake_client.create_review_calls) == 1
    call = fake_client.create_review_calls[0]
    assert call["commit_id"] == HEAD_SHA
    assert call["comments"] == [
        {"path": "app.py", "line": 3, "side": "RIGHT", "body": call["comments"][0]["body"]}
    ]
    assert "Off-by-one" in call["comments"][0]["body"]
    assert "No tests changed" in call["body"]

    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "published"
    assert analysis_run.github_review_id == 555
    assert analysis_run.github_review_error is None


def test_publish_with_no_findings_posts_clean_bill_of_health(db_session, monkeypatch):
    _, analysis_run = _completed_run(db_session)
    fake_client = FakeGitHubClient(live_pull_request=_live_pull_request())
    _patch_client(monkeypatch, fake_client)

    response = publish_analysis_review(db_session, analysis_run.id)

    assert response.status == "published"
    assert response.comments_published == 0
    call = fake_client.create_review_calls[0]
    assert call["comments"] == []
    assert "found no issues" in call["body"]


# --- guard clauses (no GitHub call should happen) -----------------------------


def test_publish_rejects_incomplete_run(db_session, monkeypatch):
    pull_request = create_synced_pull_request(db_session)
    analysis_run = create_analysis_run(db_session, pull_request, status="running")

    def _unexpected_client():
        raise AssertionError("GitHubClient should not be constructed for an incomplete run")

    monkeypatch.setattr(github_review_service, "GitHubClient", _unexpected_client)

    with pytest.raises(AnalysisRunNotCompletedError):
        publish_analysis_review(db_session, analysis_run.id)


@pytest.mark.parametrize("existing_status", ["published", "publishing"])
def test_publish_rejects_when_already_published_or_in_progress(db_session, monkeypatch, existing_status):
    _, analysis_run = _completed_run(db_session)
    analysis_run.github_review_status = existing_status
    db_session.commit()

    def _unexpected_client():
        raise AssertionError("GitHubClient should not be constructed when publish is blocked")

    monkeypatch.setattr(github_review_service, "GitHubClient", _unexpected_client)

    with pytest.raises(GitHubReviewAlreadyPublishedError):
        publish_analysis_review(db_session, analysis_run.id)

    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == existing_status


def test_publish_rejects_unsynchronized_pull_request_and_releases_claim(db_session, monkeypatch):
    repository = create_repository(db_session, github_id=None)
    pull_request = create_pull_request(db_session, repository, synchronized=False, head_sha=None)
    analysis_run = create_analysis_run(db_session, pull_request, status="completed", analyzed_head_sha=None)

    def _unexpected_client():
        raise AssertionError("GitHubClient should not be constructed for an unsynchronized pull request")

    monkeypatch.setattr(github_review_service, "GitHubClient", _unexpected_client)

    with pytest.raises(UnsynchronizedPullRequestError):
        publish_analysis_review(db_session, analysis_run.id)

    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "not_published"


# --- stale-PR detection --------------------------------------------------------


def test_publish_rejects_when_pull_request_changed_since_analysis(db_session, monkeypatch):
    _, analysis_run = _completed_run(db_session, analyzed_head_sha=HEAD_SHA)
    fake_client = FakeGitHubClient(live_pull_request=_live_pull_request(sha="b" * 40))
    _patch_client(monkeypatch, fake_client)

    with pytest.raises(PullRequestChangedSinceAnalysisError):
        publish_analysis_review(db_session, analysis_run.id)

    assert fake_client.create_review_calls == []
    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "not_published"


# --- GitHub failure isolation ---------------------------------------------------


def test_publish_marks_failed_when_fetching_live_pull_request_fails(db_session, monkeypatch):
    _, analysis_run = _completed_run(db_session)
    fake_client = FakeGitHubClient(get_error=ClientUnauthorizedError("access denied"))
    _patch_client(monkeypatch, fake_client)

    with pytest.raises(GitHubUnauthorizedError):
        publish_analysis_review(db_session, analysis_run.id)

    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "failed"
    assert analysis_run.github_review_error


def test_publish_marks_failed_when_create_review_hits_rate_limit(db_session, monkeypatch):
    _, analysis_run = _completed_run(db_session)
    fake_client = FakeGitHubClient(
        live_pull_request=_live_pull_request(), review_error=ClientRateLimitError("rate limited")
    )
    _patch_client(monkeypatch, fake_client)

    with pytest.raises(GitHubRateLimitError):
        publish_analysis_review(db_session, analysis_run.id)

    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "failed"
    assert len(fake_client.create_review_calls) == 1


def test_publish_maps_github_validation_error(db_session, monkeypatch):
    _, analysis_run = _completed_run(db_session)
    fake_client = FakeGitHubClient(
        live_pull_request=_live_pull_request(), review_error=ClientValidationError("invalid comment position")
    )
    _patch_client(monkeypatch, fake_client)

    with pytest.raises(GitHubValidationError):
        publish_analysis_review(db_session, analysis_run.id)

    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "failed"


def test_publish_can_be_retried_after_a_failed_attempt(db_session, monkeypatch):
    _, analysis_run = _completed_run(db_session)
    failing_client = FakeGitHubClient(get_error=ClientUnauthorizedError("access denied"))
    monkeypatch.setattr(github_review_service, "GitHubClient", lambda: failing_client)
    with pytest.raises(GitHubUnauthorizedError):
        publish_analysis_review(db_session, analysis_run.id)
    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "failed"

    succeeding_client = FakeGitHubClient(live_pull_request=_live_pull_request())
    monkeypatch.setattr(github_review_service, "GitHubClient", lambda: succeeding_client)

    response = publish_analysis_review(db_session, analysis_run.id)

    assert response.status == "published"
    db_session.refresh(analysis_run)
    assert analysis_run.github_review_status == "published"


# --- concurrency guard ----------------------------------------------------------


def test_claim_publish_slot_is_atomic_and_single_winner(db_session):
    _, analysis_run = _completed_run(db_session)

    first = github_review_service._claim_publish_slot(db_session, analysis_run.id)
    second = github_review_service._claim_publish_slot(db_session, analysis_run.id)

    assert first is True
    assert second is False
    stored = db_session.scalar(select(AnalysisRun).where(AnalysisRun.id == analysis_run.id))
    assert stored.github_review_status == "publishing"
