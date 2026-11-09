from typing import TYPE_CHECKING
from datetime import datetime
from sqlalchemy import Float, Integer, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database import Base

if TYPE_CHECKING:
    from app.models.property import Property
    from app.models.user import User


class InvestmentAnalysis(Base):
    __tablename__ = "investment_analyses"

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

    # Financial Inputs
    purchase_price: Mapped[float] = mapped_column(Float, default=0.0)
    down_payment: Mapped[float] = mapped_column(Float, default=0.0)
    loan_amount: Mapped[float] = mapped_column(Float, default=0.0)
    interest_rate: Mapped[float] = mapped_column(Float, default=0.0)
    loan_tenure_years: Mapped[int] = mapped_column(Integer, default=0)
    monthly_rent: Mapped[float] = mapped_column(Float, default=0.0)
    vacancy_rate: Mapped[float] = mapped_column(Float, default=0.0)
    maintenance_monthly: Mapped[float] = mapped_column(Float, default=0.0)
    property_tax_annual: Mapped[float] = mapped_column(Float, default=0.0)
    insurance_annual: Mapped[float] = mapped_column(Float, default=0.0)
    other_expenses_monthly: Mapped[float] = mapped_column(Float, default=0.0)
    annual_appreciation_rate: Mapped[float] = mapped_column(Float, default=5.0)
    annual_rent_growth_rate: Mapped[float] = mapped_column(Float, default=3.0)
    annual_expense_growth_rate: Mapped[float] = mapped_column(Float, default=3.0)

    # Calculated Financial Outputs
    monthly_emi: Mapped[float] = mapped_column(Float, default=0.0)
    total_interest_payable: Mapped[float] = mapped_column(Float, default=0.0)
    total_loan_repayment: Mapped[float] = mapped_column(Float, default=0.0)
    gross_rental_yield: Mapped[float] = mapped_column(Float, default=0.0)
    rental_yield: Mapped[float] = mapped_column(Float, default=0.0)  # Legacy alias
    net_operating_income: Mapped[float] = mapped_column(Float, default=0.0)
    net_rental_yield: Mapped[float] = mapped_column(Float, default=0.0)
    cap_rate: Mapped[float] = mapped_column(Float, default=0.0)
    monthly_cash_flow: Mapped[float] = mapped_column(Float, default=0.0)
    annual_cash_flow: Mapped[float] = mapped_column(Float, default=0.0)
    total_cash_invested: Mapped[float] = mapped_column(Float, default=0.0)
    cash_on_cash_return: Mapped[float] = mapped_column(Float, default=0.0)
    roi: Mapped[float] = mapped_column(Float, default=0.0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Relationships
    property: Mapped["Property"] = relationship(
        "Property",
        back_populates="analyses",
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="analyses",
    )
