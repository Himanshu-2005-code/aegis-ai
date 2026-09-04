from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PullRequestCreate(BaseModel):
    number: int
    title: str
    description: str | None = None
    author: str
    source_branch: str
    target_branch: str
    state: str = "open"
    github_url: str | None = None
    head_sha: str | None = None
    github_created_at: datetime | None = None
    github_updated_at: datetime | None = None
    changed_files: int = 0
    additions: int = 0
    deletions: int = 0


class PullRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    repository_id: int
    number: int
    title: str
    description: str | None
    author: str
    source_branch: str
    target_branch: str
    state: str
    github_url: str | None
    head_sha: str | None
    github_created_at: datetime | None
    github_updated_at: datetime | None
    changed_files: int
    additions: int
    deletions: int
    created_at: datetime
    updated_at: datetime


class ChangedFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pull_request_id: int
    github_file_sha: str | None
    filename: str
    previous_filename: str | None
    status: str
    additions: int
    deletions: int
    changes: int
    blob_url: str | None
    raw_url: str | None
    patch: str | None
    created_at: datetime
    updated_at: datetime


class PullRequestDiffResponse(BaseModel):
    pull_request_id: int
    files: list[ChangedFileResponse]
