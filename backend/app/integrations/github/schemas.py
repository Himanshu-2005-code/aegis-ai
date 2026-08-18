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
    source_branch: str
    target_branch: str
    changed_files: int
    additions: int
    deletions: int