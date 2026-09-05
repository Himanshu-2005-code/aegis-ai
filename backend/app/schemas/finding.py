from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

FindingStatus = Literal["open", "resolved", "dismissed"]


class FindingUpdate(BaseModel):
    status: FindingStatus


class FindingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    analysis_run_id: int
    severity: str
    status: str
    title: str
    description: str
    file_path: str | None
    line_number: int | None
    rule_id: str | None
    confidence: float | None
    created_at: datetime
