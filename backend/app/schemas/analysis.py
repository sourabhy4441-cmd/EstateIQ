from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class AnalysisCalculateRequest(BaseModel):
    purchase_price: float = Field(gt=0, description="Property purchase price")
    down_payment: float = Field(default=0.0, ge=0, description="Down payment amount")
    interest_rate: float = Field(default=8.5, ge=0, le=100, description="Annual mortgage interest rate (%)")
    loan_tenure_years: int = Field(default=20, ge=0, le=50, description="Mortgage tenure in years")
    monthly_rent: float = Field(default=0.0, ge=0, description="Expected monthly rental income")
    vacancy_rate: float = Field(default=5.0, ge=0, le=100, description="Expected vacancy rate (%)")
    maintenance_monthly: float = Field(default=0.0, ge=0, description="Monthly maintenance / HOA fee")
    property_tax_annual: float = Field(default=0.0, ge=0, description="Annual property tax")
    insurance_annual: float = Field(default=0.0, ge=0, description="Annual property insurance")
    other_expenses_monthly: float = Field(default=0.0, ge=0, description="Other monthly operational expenses")
    annual_appreciation_rate: float = Field(default=5.0, ge=-50, le=100, description="Projected property appreciation (%)")
    annual_rent_growth_rate: float = Field(default=3.0, ge=-50, le=100, description="Projected annual rent growth (%)")
    annual_expense_growth_rate: float = Field(default=3.0, ge=-50, le=100, description="Projected annual expense inflation (%)")


class AnalysisCreate(AnalysisCalculateRequest):
    property_id: int = Field(description="Target property ID")


class AnalysisUpdate(BaseModel):
    purchase_price: Optional[float] = Field(default=None, gt=0)
    down_payment: Optional[float] = Field(default=None, ge=0)
    interest_rate: Optional[float] = Field(default=None, ge=0, le=100)
    loan_tenure_years: Optional[int] = Field(default=None, ge=0, le=50)
    monthly_rent: Optional[float] = Field(default=None, ge=0)
    vacancy_rate: Optional[float] = Field(default=None, ge=0, le=100)
    maintenance_monthly: Optional[float] = Field(default=None, ge=0)
    property_tax_annual: Optional[float] = Field(default=None, ge=0)
    insurance_annual: Optional[float] = Field(default=None, ge=0)
    other_expenses_monthly: Optional[float] = Field(default=None, ge=0)
    annual_appreciation_rate: Optional[float] = Field(default=None, ge=-50, le=100)
    annual_rent_growth_rate: Optional[float] = Field(default=None, ge=-50, le=100)
    annual_expense_growth_rate: Optional[float] = Field(default=None, ge=-50, le=100)


class ScenarioProjectionItem(BaseModel):
    year: int
    projected_property_value: float
    projected_annual_rent: float
    projected_operating_expenses: float
    projected_noi: float
    projected_annual_cash_flow: float
    cumulative_cash_flow: float
    remaining_loan_balance: float
    projected_equity: float
    total_wealth_created: float


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    property_id: int
    user_id: int

    # Financial Inputs
    purchase_price: float
    down_payment: float
    loan_amount: float
    interest_rate: float
    loan_tenure_years: int
    monthly_rent: float
    vacancy_rate: float
    maintenance_monthly: float
    property_tax_annual: float
    insurance_annual: float
    other_expenses_monthly: float
    annual_appreciation_rate: float
    annual_rent_growth_rate: float
    annual_expense_growth_rate: float

    # Core Computed Metrics
    monthly_emi: float
    total_interest_payable: float
    total_loan_repayment: float
    gross_rental_yield: float
    rental_yield: float
    net_operating_income: float
    net_rental_yield: float
    cap_rate: float
    monthly_cash_flow: float
    annual_cash_flow: float
    total_cash_invested: float
    cash_on_cash_return: float
    roi: float

    created_at: datetime
    projections: Optional[List[ScenarioProjectionItem]] = None


class AnalysisCalculateResponse(BaseModel):
    # Inputs
    purchase_price: float
    down_payment: float
    loan_amount: float
    interest_rate: float
    loan_tenure_years: int
    monthly_rent: float
    vacancy_rate: float
    vacancy_loss_annual: float
    effective_gross_income: float
    maintenance_monthly: float
    property_tax_annual: float
    insurance_annual: float
    other_expenses_monthly: float
    annual_gross_income: float
    annual_operating_expenses: float
    monthly_operating_expenses: float

    # Calculated Financial Outputs
    net_operating_income: float
    gross_rental_yield: float
    net_rental_yield: float
    cap_rate: float
    monthly_emi: float
    total_interest_payable: float
    total_loan_repayment: float
    monthly_cash_flow: float
    annual_cash_flow: float
    total_cash_invested: float
    cash_on_cash_return: float
    roi: float

    # Projections
    projections: List[ScenarioProjectionItem]
