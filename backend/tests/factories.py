"""Shared test-support helpers for building analysis-pipeline fixtures.

These helpers exist because the analysis/AI-review tests need consistent,
low-boilerplate ways to build either real database rows (repository, pull
request, changed file, analysis run) or fully in-memory AnalysisContext
objects, without duplicating that setup across every test module.
"""
from datetime import datetime, timezone

from app.models.analysis_run import AnalysisRun
from app.models.changed_file import ChangedFile
from app.models.finding import Finding
from app.models.pull_request import PullRequest
from app.models.repository import Repository
from app.models.user import User
from app.schemas.analysis_run import (
    AnalysisContext,
    AnalysisContextChangedFile,
    AnalysisContextDiffSummary,
    AnalysisContextPullRequest,
    AnalysisContextRepository,
)
from app.services.auth_service import SESSION_COOKIE_NAME, create_session_token
from app.services.credit_service import add_credits

UTC_NOW = datetime(2024, 1, 1, tzinfo=timezone.utc)

TODO_PATCH = (
    "@@ -0,0 +1,3 @@\n"
    "+def add(a, b):\n"
    "+    # TODO: handle overflow\n"
    "+    return a + b\n"
)


class FakeProvider:
    """A local, in-memory LLMProvider stand-in. Never makes network calls."""

    def __init__(self, raw=None, *, error=None):
        self._raw = raw
        self._error = error

    def review(self, prompt):
        if self._error is not None:
            raise self._error
        return self._raw


class FakeGitHubClient:
    """A local, in-memory GitHubClient stand-in. Never makes network calls."""

    def __init__(
        self,
        *,
        repository=None,
        repository_error=None,
        pull_requests=None,
        pull_requests_error=None,
        files_by_number=None,
        files_error=None,
        live_pull_request=None,
        get_error=None,
        review_result=None,
        review_error=None,
    ):
        self._repository = repository
        self._repository_error = repository_error
        self._pull_requests = pull_requests or []
        self._pull_requests_error = pull_requests_error
        self._files_by_number = files_by_number or {}
        self._files_error = files_error
        self._live_pull_request = live_pull_request
        self._get_error = get_error
        self._review_result = review_result
        self._review_error = review_error
        self.create_review_calls = []
        self.closed = False

    def get_repository(self, owner, name):
        if self._repository_error is not None:
            raise self._repository_error
        return self._repository

    def get_pull_requests(self, owner, name):
        if self._pull_requests_error is not None:
            raise self._pull_requests_error
        return self._pull_requests

    def get_pull_request_files(self, owner, name, number):
        if self._files_error is not None:
            raise self._files_error
        return self._files_by_number.get(number, [])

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


def create_repository(db, *, github_id=111, owner="acme", name="widgets", default_branch="main", language="python", **overrides):
    repository = Repository(
        github_id=github_id,
        owner=owner,
        name=name,
        full_name=f"{owner}/{name}",
        url=f"https://github.com/{owner}/{name}",
        default_branch=default_branch,
        language=language,
        **overrides,
    )
    db.add(repository)
    db.commit()
    db.refresh(repository)
    return repository


def create_pull_request(db, repository, *, number=1, synchronized=True, **overrides):
    defaults = dict(
        title="Add feature",
        description="Body",
        author="octocat",
        source_branch="feature",
        target_branch="main",
        state="open",
        github_url=f"https://github.com/{repository.full_name}/pull/{number}" if synchronized else None,
        github_created_at=UTC_NOW if synchronized else None,
        github_updated_at=UTC_NOW if synchronized else None,
    )
    defaults.update(overrides)
    pull_request = PullRequest(
        repository_id=repository.id,
        number=number,
        **defaults,
    )
    db.add(pull_request)
    db.commit()
    db.refresh(pull_request)
    return pull_request


def create_changed_file(
    db,
    pull_request,
    *,
    filename="app.py",
    status="modified",
    additions=1,
    deletions=0,
    changes=1,
    patch="@@ -1,1 +1,1 @@\n+print('hi')\n",
    **overrides,
):
    changed_file = ChangedFile(
        pull_request_id=pull_request.id,
        filename=filename,
        status=status,
        additions=additions,
        deletions=deletions,
        changes=changes,
        patch=patch,
        **overrides,
    )
    db.add(changed_file)
    db.commit()
    db.refresh(changed_file)
    return changed_file


def create_analysis_run(db, pull_request, *, status="running", **overrides):
    analysis_run = AnalysisRun(pull_request_id=pull_request.id, status=status, **overrides)
    db.add(analysis_run)
    db.commit()
    db.refresh(analysis_run)
    return analysis_run


def create_finding(db, analysis_run, **overrides):
    defaults = dict(
        severity="medium",
        status="open",
        title="Example finding",
        description="Example finding description.",
        file_path="app.py",
        line_number=2,
        rule_id="AI_BUG",
        confidence=0.8,
    )
    defaults.update(overrides)
    finding = Finding(analysis_run_id=analysis_run.id, **defaults)
    db.add(finding)
    db.commit()
    db.refresh(finding)
    return finding


def create_synced_pull_request(db, **overrides):
    """Create a repository + pull request that both look GitHub-synchronized."""
    repository = create_repository(db)
    return create_pull_request(db, repository, **overrides)


def create_authenticated_user(db, client, *, credits_balance=1000, username="octocat", github_id=583231, **overrides):
    """Create a real user, fund it via the real credit ledger, and log the
    shared test `client` in as that user (sets the session cookie) - the
    one-line setup every test that hits a credit-gated endpoint (e.g.
    POST /pulls/{id}/analysis) now needs before it can succeed."""
    defaults = dict(username=username, email=f"{username}@example.com", github_id=github_id)
    defaults.update(overrides)
    user = User(**defaults)
    db.add(user)
    db.commit()
    db.refresh(user)

    if credits_balance > 0:
        add_credits(db, user.id, credits_balance, reference="test_setup")

    client.cookies.set(SESSION_COOKIE_NAME, create_session_token(user.id))
    return user


def no_ai_provider(monkeypatch):
    """Force analysis_preparation_service to see no configured AI provider."""
    monkeypatch.setattr(
        "app.services.analysis_preparation_service.get_configured_provider", lambda: None
    )


def make_changed_file(
    filename="app.py",
    patch="",
    *,
    previous_filename=None,
    status="modified",
    additions=0,
    deletions=0,
    changes=None,
    github_file_sha=None,
):
    """Build an in-memory AnalysisContextChangedFile (no database involved)."""
    return AnalysisContextChangedFile(
        filename=filename,
        previous_filename=previous_filename,
        status=status,
        additions=additions,
        deletions=deletions,
        changes=changes if changes is not None else additions + deletions,
        patch=patch,
        github_file_sha=github_file_sha,
    )


def make_analysis_context(changed_files, *, pull_request_number=1, pull_request_title="Add feature"):
    """Build a fully in-memory AnalysisContext (no database involved)."""
    context_files = list(changed_files)
    total_additions = sum(item.additions for item in context_files)
    total_deletions = sum(item.deletions for item in context_files)
    return AnalysisContext(
        analysis_id=1,
        repository=AnalysisContextRepository(
            id=1,
            github_id=1,
            owner="acme",
            name="widgets",
            full_name="acme/widgets",
            url="https://github.com/acme/widgets",
            default_branch="main",
            language="python",
        ),
        pull_request=AnalysisContextPullRequest(
            id=1,
            number=pull_request_number,
            title=pull_request_title,
            body=None,
            state="open",
            author="octocat",
            source_branch="feature",
            target_branch="main",
            github_url="https://github.com/acme/widgets/pull/1",
            additions=total_additions,
            deletions=total_deletions,
            changed_files=len(context_files),
            synchronized_at=UTC_NOW,
        ),
        changed_files=context_files,
        diff_summary=AnalysisContextDiffSummary(
            changed_file_count=len(context_files),
            files_with_patches=len(context_files),
            files_missing_patches=0,
            additions=total_additions,
            deletions=total_deletions,
        ),
    )
