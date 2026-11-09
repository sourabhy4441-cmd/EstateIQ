
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class PropertyCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    city: str = Field(min_length=2, max_length=100)
    property_type: str = Field(min_length=2, max_length=50)
    price: float = Field(gt=0)
    area: float = Field(gt=0)
    expected_rent: float = Field(default=0, ge=0)


class PropertyUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    property_type: str | None = Field(default=None, min_length=2, max_length=50)
    price: float | None = Field(default=None, gt=0)
    area: float | None = Field(default=None, gt=0)
    expected_rent: float | None = Field(default=None, ge=0)


class PropertyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    title: str
    city: str
    property_type: str
    price: float
    area: float
    expected_rent: float
    created_at: datetime
