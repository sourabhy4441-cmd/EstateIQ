from typing import TYPE_CHECKING, List
from datetime import datetime
from sqlalchemy import String, Float, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.analysis import InvestmentAnalysis
    from app.models.ai import AIEvaluation
    from app.models.favorite import Favorite


class Property(Base):
    __tablename__ = "properties"

    id: Mapped[int] = mapped_column(primary_key=True)

    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    city: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    property_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    price: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    area: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    expected_rent: Mapped[float] = mapped_column(
        Float,
        default=0
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    owner: Mapped["User"] = relationship(
        "User",
        back_populates="properties",
    )

    analyses: Mapped[List["InvestmentAnalysis"]] = relationship(
        "InvestmentAnalysis",
        back_populates="property",
        cascade="all, delete-orphan",
    )

    ai_evaluations: Mapped[List["AIEvaluation"]] = relationship(
        "AIEvaluation",
        back_populates="property",
        cascade="all, delete-orphan",
    )

    favorites: Mapped[List["Favorite"]] = relationship(
        "Favorite",
        back_populates="property",
        cascade="all, delete-orphan",
    )
