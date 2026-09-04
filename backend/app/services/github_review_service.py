from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.integrations.github.client import (
    GitHubClient,
    GitHubClientError,
    GitHubMalformedResponseError as ClientMalformedResponseError,
    GitHubRateLimitError as ClientRateLimitError,
    GitHubRepositoryNotFoundError,
    GitHubUnauthorizedError as ClientUnauthorizedError,
    GitHubValidationError as ClientValidationError,
)
from app.models.analysis_run import AnalysisRun
from app.models.finding import Finding
from app.models.pull_request import PullRequest
from app.schemas.github_review import GitHubReviewPublishResponse
from app.services.analysis_service import get_analysis_run_or_raise
from app.services.errors import (
    AnalysisRunNotCompletedError,
    GitHubMalformedResponseError,
    GitHubNotFoundError,
    GitHubRateLimitError,
    GitHubReviewAlreadyPublishedError,
    GitHubSyncError,
    GitHubUnauthorizedError,
    GitHubValidationError,
    PullRequestChangedSinceAnalysisError,
    PullRequestNotFoundError,
    UnsynchronizedPullRequestError,
)

_CLAIMABLE_STATUSES = ("not_published", "failed")


def publish_analysis_review(db: Session, analysis_id: int) -> GitHubReviewPublishResponse:
    analysis_run = get_analysis_run_or_raise(db, analysis_id)

    if analysis_run.status != "completed":
        raise AnalysisRunNotCompletedError("Analysis run has not completed; nothing to publish")

    if not _claim_publish_slot(db, analysis_run.id):
        raise GitHubReviewAlreadyPublishedError(
            "This analysis run's findings have already been published, or a publish is already in progress"
        )
    db.refresh(analysis_run)

    pull_request = db.get(PullRequest, analysis_run.pull_request_id)
    if pull_request is None:
        _reset_to_not_published(db, analysis_run)
        raise PullRequestNotFoundError("Pull request not found")

    repository = pull_request.repository
    if (
        repository is None
        or repository.github_id is None
        or pull_request.github_url is None
        or pull_request.head_sha is None
    ):
        _reset_to_not_published(db, analysis_run)
        raise UnsynchronizedPullRequestError("Pull request has not been synchronized with GitHub")

    findings = list(
        db.scalars(
            select(Finding).where(Finding.analysis_run_id == analysis_run.id).order_by(Finding.id)
        ).all()
    )

    client = GitHubClient()
    try:
        live_pull_request = client.get_pull_request(repository.owner, repository.name, pull_request.number)
    except GitHubRepositoryNotFoundError as exc:
        client.close()
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubNotFoundError(str(exc)) from exc
    except ClientUnauthorizedError as exc:
        client.close()
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubUnauthorizedError(str(exc)) from exc
    except ClientRateLimitError as exc:
        client.close()
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubRateLimitError(str(exc)) from exc
    except ClientMalformedResponseError as exc:
        client.close()
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubMalformedResponseError(str(exc)) from exc
    except GitHubClientError as exc:
        client.close()
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubSyncError(str(exc)) from exc

    if live_pull_request.sha != analysis_run.analyzed_head_sha:
        client.close()
        _reset_to_not_published(db, analysis_run)
        raise PullRequestChangedSinceAnalysisError(
            "The pull request has new commits since this analysis ran; re-run analysis before publishing"
        )

    comments, summary_body = _build_review_payload(findings)

    try:
        review = client.create_review(
            repository.owner,
            repository.name,
            pull_request.number,
            commit_id=live_pull_request.sha,
            body=summary_body,
            comments=comments,
        )
    except GitHubRepositoryNotFoundError as exc:
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubNotFoundError(str(exc)) from exc
    except ClientUnauthorizedError as exc:
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubUnauthorizedError(str(exc)) from exc
    except ClientRateLimitError as exc:
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubRateLimitError(str(exc)) from exc
    except ClientValidationError as exc:
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubValidationError(str(exc)) from exc
    except ClientMalformedResponseError as exc:
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubMalformedResponseError(str(exc)) from exc
    except GitHubClientError as exc:
        _fail_publish(db, analysis_run, str(exc))
        raise GitHubSyncError(str(exc)) from exc
    finally:
        client.close()

    analysis_run.github_review_status = "published"
    analysis_run.github_review_id = review["id"]
    analysis_run.github_review_published_at = datetime.now(timezone.utc)
    analysis_run.github_review_error = None
    db.commit()
    db.refresh(analysis_run)

    return GitHubReviewPublishResponse(
        analysis_id=analysis_run.id,
        status=analysis_run.github_review_status,
        github_review_id=analysis_run.github_review_id,
        published_at=analysis_run.github_review_published_at,
        comments_published=len(comments),
        findings_skipped=len(findings) - len(comments),
    )


def _claim_publish_slot(db: Session, analysis_run_id: int) -> bool:
    """Atomically flip not_published/failed -> publishing so two concurrent
    publish requests for the same run cannot both proceed to GitHub.
    """
    result = db.execute(
        update(AnalysisRun)
        .where(
            AnalysisRun.id == analysis_run_id,
            AnalysisRun.github_review_status.in_(_CLAIMABLE_STATUSES),
        )
        .values(github_review_status="publishing")
    )
    db.commit()
    return result.rowcount == 1


def _reset_to_not_published(db: Session, analysis_run: AnalysisRun) -> None:
    """Release a claimed publish slot after a precondition check fails before
    any GitHub call was made, so the run remains retryable without looking
    like a prior publish attempt failed.
    """
    analysis_run.github_review_status = "not_published"
    db.commit()


def _fail_publish(db: Session, analysis_run: AnalysisRun, error_message: str) -> None:
    analysis_run.github_review_status = "failed"
    analysis_run.github_review_error = error_message
    db.commit()


def _build_review_payload(findings: list[Finding]) -> tuple[list[dict], str]:
    inline_comments: list[dict] = []
    general_notes: list[str] = []

    for finding in findings:
        body = _format_finding_body(finding)
        if finding.file_path is not None and finding.line_number is not None:
            inline_comments.append(
                {
                    "path": finding.file_path,
                    "line": finding.line_number,
                    "side": "RIGHT",
                    "body": body,
                }
            )
        else:
            general_notes.append(body)

    if not findings:
        return inline_comments, "Aegis AI analyzed this pull request and found no issues."

    summary_lines = [f"Aegis AI analyzed this pull request and found {len(findings)} finding(s)."]
    if general_notes:
        summary_lines.append("")
        summary_lines.append("File-level / general findings:")
        summary_lines.extend(f"- {note}" for note in general_notes)

    return inline_comments, "\n".join(summary_lines)


def _format_finding_body(finding: Finding) -> str:
    confidence_pct = f"{round(finding.confidence * 100)}%" if finding.confidence is not None else "n/a"
    return (
        f"**[{finding.severity.upper()}] {finding.title}**\n\n"
        f"{finding.description}\n\n"
        f"_rule: {finding.rule_id or 'unknown'} - confidence: {confidence_pct}_"
    )
