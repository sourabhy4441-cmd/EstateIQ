
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.property import Property
from app.models.user import User
from app.schemas.property import (
    PropertyCreate,
    PropertyUpdate,
    PropertyResponse,
)
from app.api.routes.auth import get_current_user

router = APIRouter(prefix="/properties", tags=["properties"])


# CREATE PROPERTY
@router.post(
    "/",
    response_model=PropertyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_property(
    data: PropertyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    new_property = Property(
        **data.model_dump(),
        owner_id=current_user.id,
    )

    db.add(new_property)
    db.commit()
    db.refresh(new_property)

    return new_property


# GET ALL USER PROPERTIES
@router.get("/", response_model=list[PropertyResponse])
def get_properties(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Property)
        .filter(Property.owner_id == current_user.id)
        .order_by(Property.created_at.desc())
        .all()
    )


# GET SINGLE PROPERTY
@router.get("/{property_id}", response_model=PropertyResponse)
def get_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_obj = db.query(Property).filter(
        Property.id == property_id,
        Property.owner_id == current_user.id,
    ).first()

    if not property_obj:
        raise HTTPException(
            status_code=404,
            detail="Property not found",
        )

    return property_obj


# UPDATE PROPERTY
@router.put("/{property_id}", response_model=PropertyResponse)
def update_property(
    property_id: int,
    data: PropertyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_obj = db.query(Property).filter(
        Property.id == property_id,
        Property.owner_id == current_user.id,
    ).first()

    if not property_obj:
        raise HTTPException(
            status_code=404,
            detail="Property not found",
        )

    update_data = data.model_dump(
        exclude_unset=True,
        exclude_none=True,
    )

    for key, value in update_data.items():
        setattr(property_obj, key, value)

    db.commit()
    db.refresh(property_obj)

    return property_obj


# DELETE PROPERTY
@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_obj = db.query(Property).filter(
        Property.id == property_id,
        Property.owner_id == current_user.id,
    ).first()

    if not property_obj:
        raise HTTPException(
            status_code=404,
            detail="Property not found",
        )

    db.delete(property_obj)
    db.commit()

    return None
