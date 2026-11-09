from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db

router = APIRouter()


@router.get("/health", tags=["health"])
def health_check():
    return {
        "status": "ok",
        "service": "real-estate-investment-advisor-api"
    }


@router.get("/health/db", tags=["health"])
def database_health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "connected",
            "database": "PostgreSQL",
            "message": "Database connection successful"
        }

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )