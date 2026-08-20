from datetime import datetime

from pydantic import BaseModel, ConfigDict, HttpUrl


class RepositoryCreate(BaseModel):
    github_id: int | None = None
    owner: str
    name: str
    full_name: str
    url: HttpUrl
    default_branch: str
    language: str | None = None
    status: str = "active"


class RepositoryUpdate(BaseModel):
    github_id: int | None = None
    owner: str | None = None
    name: str | None = None
    full_name: str | None = None
    url: HttpUrl | None = None
    default_branch: str | None = None
    language: str | None = None
    status: str | None = None


class RepositoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    github_id: int | None
    owner: str
    name: str
    full_name: str
    url: str
    default_branch: str
    language: str | None
    status: str
    created_at: datetime
    updated_at: datetime


class RepositorySyncResponse(BaseModel):
    repository_id: int
    pull_requests_synced: int
    files_synced: int
    status: str
