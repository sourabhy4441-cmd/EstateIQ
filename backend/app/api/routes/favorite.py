from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.property import Property
from app.models.favorite import Favorite
from app.models.user import User
from app.api.routes.auth import get_current_user
from app.schemas.favorite import (
    FavoriteCreate,
    FavoriteResponse,
    FavoriteCheckResponse,
)

router = APIRouter(prefix="/favorites", tags=["favorites"])


# 1. ADD PROPERTY TO FAVORITES
@router.post("/", response_model=FavoriteResponse, status_code=status.HTTP_201_CREATED)
def add_favorite(
    data: FavoriteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify property exists and belongs to authenticated user
    prop = (
        db.query(Property)
        .filter(Property.id == data.property_id, Property.owner_id == current_user.id)
        .first()
    )
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found or access denied.",
        )

    # Check if already favorited
    existing = (
        db.query(Favorite)
        .filter(
            Favorite.user_id == current_user.id,
            Favorite.property_id == data.property_id,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Property is already saved in favorites.",
        )

    new_favorite = Favorite(
        user_id=current_user.id,
        property_id=data.property_id,
        notes=data.notes,
    )
    db.add(new_favorite)
    db.commit()
    db.refresh(new_favorite)

    return new_favorite


# 2. REMOVE PROPERTY FROM FAVORITES
@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    favorite = (
        db.query(Favorite)
        .filter(
            Favorite.user_id == current_user.id,
            Favorite.property_id == property_id,
        )
        .first()
    )
    if not favorite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Favorite not found for this property.",
        )

    db.delete(favorite)
    db.commit()
    return None


# 3. LIST ALL USER FAVORITES
@router.get("/", response_model=List[FavoriteResponse])
def list_favorites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Favorite)
        .filter(Favorite.user_id == current_user.id)
        .order_by(Favorite.created_at.desc())
        .all()
    )


# 4. CHECK IF SPECIFIC PROPERTY IS FAVORITED
@router.get("/check/{property_id}", response_model=FavoriteCheckResponse)
def check_favorite(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    favorite = (
        db.query(Favorite)
        .filter(
            Favorite.user_id == current_user.id,
            Favorite.property_id == property_id,
        )
        .first()
    )
    return FavoriteCheckResponse(
        is_favorite=favorite is not None,
        favorite_id=favorite.id if favorite else None,
    )
