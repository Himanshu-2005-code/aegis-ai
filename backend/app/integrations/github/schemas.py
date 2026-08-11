from pydantic import BaseModel, HttpUrl


class GitHubRepository(BaseModel):
    id: int
    name: str
    full_name: str
    owner: str
    html_url: HttpUrl


class GitHubPullRequest(BaseModel):
    number: int
    title: str
    body: str | None
    state: str
    html_url: HttpUrl
    user: str