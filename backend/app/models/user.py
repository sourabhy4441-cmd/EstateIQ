from typing import TYPE_CHECKING, List
from datetime import datetime
from sqlalchemy import String, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base

if TYPE_CHECKING:
    from app.models.property import Property
    from app.models.analysis import InvestmentAnalysis
    from app.models.ai import AIEvaluation, AIComparison, AIAdvisorChatMessage
    from app.models.favorite import Favorite


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    properties: Mapped[List["Property"]] = relationship(
        "Property",
        back_populates="owner",
        cascade="all, delete-orphan",
    )

    analyses: Mapped[List["InvestmentAnalysis"]] = relationship(
        "InvestmentAnalysis",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    ai_evaluations: Mapped[List["AIEvaluation"]] = relationship(
        "AIEvaluation",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    ai_comparisons: Mapped[List["AIComparison"]] = relationship(
        "AIComparison",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    advisor_messages: Mapped[List["AIAdvisorChatMessage"]] = relationship(
        "AIAdvisorChatMessage",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    favorites: Mapped[List["Favorite"]] = relationship(
        "Favorite",
        back_populates="user",
        cascade="all, delete-orphan",
    )
