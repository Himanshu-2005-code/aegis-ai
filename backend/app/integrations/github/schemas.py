from datetime import datetime

from pydantic import BaseModel, HttpUrl


class GitHubRepository(BaseModel):
    id: int
    name: str
    full_name: str
    owner: str
    html_url: HttpUrl
    default_branch: str
    language: str | None


class GitHubPullRequest(BaseModel):
    number: int
    title: str
    body: str | None
    state: str
    html_url: HttpUrl
    user: str
    sha: str
    source_branch: str
    target_branch: str
    changed_files: int
    additions: int
    deletions: int
    created_at: datetime | None = None
    updated_at: datetime | None = None


class GitHubChangedFile(BaseModel):
    sha: str | None = None
    filename: str
    status: str
    additions: int = 0
    deletions: int = 0
    changes: int = 0
    blob_url: HttpUrl | None = None
    raw_url: HttpUrl | None = None
    previous_filename: str | None = None
    patch: str | None = None
