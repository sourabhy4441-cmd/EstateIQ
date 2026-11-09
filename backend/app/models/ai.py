from typing import TYPE_CHECKING, List, Dict, Any, Optional
from datetime import datetime
from sqlalchemy import String, Float, Integer, ForeignKey, DateTime, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base

if TYPE_CHECKING:
    from app.models.property import Property
    from app.models.user import User
    from app.models.analysis import InvestmentAnalysis


class AIEvaluation(Base):
    __tablename__ = "ai_evaluations"

    id: Mapped[int] = mapped_column(primary_key=True)

    property_id: Mapped[int] = mapped_column(
        ForeignKey("properties.id"),
        nullable=False,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    analysis_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("investment_analyses.id"),
        nullable=True,
        index=True,
    )

    verdict: Mapped[str] = mapped_column(String(100), nullable=False)
    attractiveness_score: Mapped[float] = mapped_column(Float, default=50.0)
    summary: Mapped[str] = mapped_column(Text, nullable=False)

    strengths: Mapped[List[str]] = mapped_column(JSON, default=list)
    weaknesses: Mapped[List[str]] = mapped_column(JSON, default=list)
    risks: Mapped[List[str]] = mapped_column(JSON, default=list)
    missing_information: Mapped[List[str]] = mapped_column(JSON, default=list)
    suggested_next_steps: Mapped[List[str]] = mapped_column(JSON, default=list)

    provider: Mapped[str] = mapped_column(String(50), default="rule-based")
    financial_metrics: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    property: Mapped["Property"] = relationship(
        "Property",
        back_populates="ai_evaluations",
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="ai_evaluations",
    )


class AIComparison(Base):
    __tablename__ = "ai_comparisons"

    id: Mapped[int] = mapped_column(primary_key=True)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    property_ids: Mapped[List[int]] = mapped_column(JSON, default=list)
    winner_property_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    comparison_summary: Mapped[str] = mapped_column(Text, nullable=False)
    property_rankings: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list)
    key_takeaways: Mapped[List[str]] = mapped_column(JSON, default=list)

    provider: Mapped[str] = mapped_column(String(50), default="rule-based")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="ai_comparisons",
    )


class AIAdvisorChatMessage(Base):
    __tablename__ = "ai_advisor_chat_messages"

    id: Mapped[int] = mapped_column(primary_key=True)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    property_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("properties.id"),
        nullable=True,
        index=True,
    )

    question: Mapped[str] = mapped_column(Text, nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    provider: Mapped[str] = mapped_column(String(50), default="rule-based")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="advisor_messages",
    )
