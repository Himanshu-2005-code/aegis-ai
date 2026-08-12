from datetime import datetime

from pydantic import BaseModel, ConfigDict, HttpUrl


class RepositoryCreate(BaseModel):
    github_id: int | None = None
    owner: str | None = None
    name: str
    full_name: str | None = None
    url: HttpUrl
    description: str | None = None
    default_branch: str | None = None
    status: str | None = None


class RepositoryUpdate(BaseModel):
    owner: str | None = None
    name: str | None = None
    full_name: str | None = None
    url: HttpUrl | None = None
    description: str | None = None
    default_branch: str | None = None
    status: str | None = None


class RepositoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    github_id: int | None
    owner: str | None
    name: str
    full_name: str | None
    url: str
    description: str | None
    default_branch: str | None
    status: str | None
    created_at: datetime
    updated_at: datetime