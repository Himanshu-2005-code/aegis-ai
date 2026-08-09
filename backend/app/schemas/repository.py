from datetime import datetime

from pydantic import BaseModel, ConfigDict, HttpUrl


class RepositoryCreate(BaseModel):
    github_id: int
    owner: str
    name: str
    url: HttpUrl


class RepositoryUpdate(BaseModel):
    owner: str | None = None
    name: str | None = None
    url: HttpUrl | None = None


class RepositoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    github_id: int
    owner: str
    name: str
    url: str
    created_at: datetime