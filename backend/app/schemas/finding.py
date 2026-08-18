from datetime import datetime

from pydantic import BaseModel, ConfigDict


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
