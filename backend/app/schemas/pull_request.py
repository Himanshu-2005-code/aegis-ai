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
    changed_files: int
    additions: int
    deletions: int
    created_at: datetime
    updated_at: datetime
