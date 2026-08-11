from datetime import datetime

from pydantic import BaseModel, ConfigDict, HttpUrl


class PullRequestCreate(BaseModel):
    repository_id: int
    number: int
    title: str
    body: str | None = None
    state: str
    html_url: HttpUrl
    user: str


class PullRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    repository_id: int
    number: int
    title: str
    body: str | None
    state: str
    html_url: str
    user: str
    created_at: datetime
