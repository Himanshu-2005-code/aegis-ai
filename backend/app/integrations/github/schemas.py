from pydantic import BaseModel, HttpUrl


class GitHubRepository(BaseModel):
    id: int
    name: str
    full_name: str
    owner: str
    html_url: HttpUrl
    private: bool
