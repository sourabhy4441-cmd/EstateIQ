from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

from app.schemas.property import PropertyResponse


class FavoriteCreate(BaseModel):
    property_id: int = Field(description="Property ID to add to favorites")
    notes: Optional[str] = Field(default=None, max_length=500, description="Optional personal notes")


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    property_id: int
    notes: Optional[str] = None
    created_at: datetime
    property: Optional[PropertyResponse] = None


class FavoriteCheckResponse(BaseModel):
    is_favorite: bool
    favorite_id: Optional[int] = None
