from datetime import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class PropertyEvaluationRequest(BaseModel):
    property_id: int = Field(description="Target property to evaluate")
    analysis_id: Optional[int] = Field(default=None, description="Optional saved analysis ID to attach")
    user_notes: Optional[str] = Field(default=None, max_length=1000, description="Optional user notes or micro-market context")


class PropertyEvaluationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    property_id: int
    user_id: int
    analysis_id: Optional[int] = None
    verdict: str
    attractiveness_score: float
    summary: str
    strengths: List[str]
    weaknesses: List[str]
    risks: List[str]
    missing_information: List[str]
    suggested_next_steps: List[str]
    provider: str
    financial_metrics: Dict[str, Any]
    created_at: datetime


class PropertyComparisonRequest(BaseModel):
    property_ids: List[int] = Field(min_length=2, max_length=5, description="List of 2 to 5 property IDs to compare")


class PropertyComparisonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    property_ids: List[int]
    winner_property_id: Optional[int] = None
    comparison_summary: str
    property_rankings: List[Dict[str, Any]]
    key_takeaways: List[str]
    provider: str
    created_at: datetime


class AdvisorChatRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1000, description="Investment query")
    property_id: Optional[int] = Field(default=None, description="Optional property context ID")


class AdvisorChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    question: str
    answer: str
    property_id: Optional[int] = None
    provider: str
    created_at: datetime


class AIStatusResponse(BaseModel):
    active_provider: str
    model: str
    gemini_configured: bool
    openai_configured: bool
