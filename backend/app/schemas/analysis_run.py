from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AnalysisRunCreate(BaseModel):
    status: str = "queued"


class AnalysisRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pull_request_id: int
    status: str
    score: int | None
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
