from datetime import datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, ConfigDict

from app.schemas.property import PropertyResponse


class ReportDataResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    property: PropertyResponse
    metrics: Dict[str, Any]
    projections: List[Dict[str, Any]]
    ai_evaluation: Optional[Dict[str, Any]] = None
    generated_at: datetime
    report_title: str
    user_email: str
