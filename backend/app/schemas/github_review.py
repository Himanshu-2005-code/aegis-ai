from datetime import datetime

from pydantic import BaseModel


class GitHubReviewPublishResponse(BaseModel):
    analysis_id: int
    status: str
    github_review_id: int | None
    published_at: datetime | None
    comments_published: int
    findings_skipped: int
