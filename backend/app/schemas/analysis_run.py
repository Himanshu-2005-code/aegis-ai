from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.finding import FindingResponse


class AnalysisRunCreate(BaseModel):
    status: str = "queued"


class AnalysisSummary(BaseModel):
    changed_file_count: int | None = None
    files_with_patches: int | None = None
    files_missing_patches: int | None = None
    additions: int | None = None
    deletions: int | None = None
    files_analyzed: int | None = None
    added_lines: int | None = None
    finding_count: int | None = None
    severity_counts: dict[str, int] | None = None
    ai_status: str | None = None
    ai: dict[str, str] | None = None


class AnalysisRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pull_request_id: int
    status: str
    score: int | None
    started_at: datetime | None
    completed_at: datetime | None
    error_message: str | None
    summary: AnalysisSummary | None
    analyzed_head_sha: str | None
    github_review_status: str
    github_review_id: int | None
    github_review_published_at: datetime | None
    github_review_error: str | None
    created_at: datetime


class AnalysisComparisonResponse(BaseModel):
    baseline_analysis_id: int
    current_analysis_id: int
    new_findings: list[FindingResponse]
    resolved_findings: list[FindingResponse]
    persisted_findings: list[FindingResponse]


class AnalysisContextRepository(BaseModel):
    id: int
    github_id: int | None
    owner: str
    name: str
    full_name: str
    url: str
    default_branch: str
    language: str | None


class AnalysisContextPullRequest(BaseModel):
    id: int
    number: int
    title: str
    body: str | None
    state: str
    author: str
    source_branch: str
    target_branch: str
    github_url: str | None
    additions: int
    deletions: int
    changed_files: int
    synchronized_at: datetime


class AnalysisContextChangedFile(BaseModel):
    filename: str
    previous_filename: str | None
    status: str
    additions: int
    deletions: int
    changes: int
    patch: str
    github_file_sha: str | None


class AnalysisContextDiffSummary(BaseModel):
    changed_file_count: int
    files_with_patches: int
    files_missing_patches: int
    additions: int
    deletions: int


class AnalysisContext(BaseModel):
    analysis_id: int
    repository: AnalysisContextRepository
    pull_request: AnalysisContextPullRequest
    changed_files: list[AnalysisContextChangedFile]
    diff_summary: AnalysisContextDiffSummary
