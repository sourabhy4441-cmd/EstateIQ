from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.analysis import InvestmentAnalysis
from app.models.property import Property
from app.models.user import User
from app.api.routes.auth import get_current_user
from app.core.calculator import (
    calculate_investment_metrics,
    generate_scenario_projections,
)
from app.schemas.analysis import (
    AnalysisCalculateRequest,
    AnalysisCalculateResponse,
    AnalysisCreate,
    AnalysisUpdate,
    AnalysisResponse,
    ScenarioProjectionItem,
)

router = APIRouter(prefix="/analyses", tags=["investment-analyses"])


def _attach_projections(analysis: InvestmentAnalysis) -> AnalysisResponse:
    """Helper to convert model to response and append dynamic multi-year scenario projections."""
    annual_operating_expenses = (
        (analysis.maintenance_monthly * 12.0)
        + analysis.property_tax_annual
        + analysis.insurance_annual
        + (analysis.other_expenses_monthly * 12.0)
    )

    projections_raw = generate_scenario_projections(
        purchase_price=analysis.purchase_price,
        down_payment=analysis.down_payment,
        interest_rate=analysis.interest_rate,
        loan_tenure_years=analysis.loan_tenure_years,
        monthly_rent=analysis.monthly_rent,
        annual_operating_expenses=annual_operating_expenses,
        vacancy_rate=analysis.vacancy_rate,
        annual_appreciation_rate=analysis.annual_appreciation_rate,
        annual_rent_growth_rate=analysis.annual_rent_growth_rate,
        annual_expense_growth_rate=analysis.annual_expense_growth_rate,
    )

    projections = [ScenarioProjectionItem(**item) for item in projections_raw]

    response_dict = {
        "id": analysis.id,
        "property_id": analysis.property_id,
        "user_id": analysis.user_id,
        "purchase_price": analysis.purchase_price,
        "down_payment": analysis.down_payment,
        "loan_amount": analysis.loan_amount,
        "interest_rate": analysis.interest_rate,
        "loan_tenure_years": analysis.loan_tenure_years,
        "monthly_rent": analysis.monthly_rent,
        "vacancy_rate": analysis.vacancy_rate,
        "maintenance_monthly": analysis.maintenance_monthly,
        "property_tax_annual": analysis.property_tax_annual,
        "insurance_annual": analysis.insurance_annual,
        "other_expenses_monthly": analysis.other_expenses_monthly,
        "annual_appreciation_rate": analysis.annual_appreciation_rate,
        "annual_rent_growth_rate": analysis.annual_rent_growth_rate,
        "annual_expense_growth_rate": analysis.annual_expense_growth_rate,
        "monthly_emi": analysis.monthly_emi,
        "total_interest_payable": analysis.total_interest_payable,
        "total_loan_repayment": analysis.total_loan_repayment,
        "gross_rental_yield": analysis.gross_rental_yield,
        "rental_yield": analysis.rental_yield,
        "net_operating_income": analysis.net_operating_income,
        "net_rental_yield": analysis.net_rental_yield,
        "cap_rate": analysis.cap_rate,
        "monthly_cash_flow": analysis.monthly_cash_flow,
        "annual_cash_flow": analysis.annual_cash_flow,
        "total_cash_invested": analysis.total_cash_invested,
        "cash_on_cash_return": analysis.cash_on_cash_return,
        "roi": analysis.roi,
        "created_at": analysis.created_at,
        "projections": projections,
    }

    return AnalysisResponse(**response_dict)


# 1. CALCULATE ON-THE-FLY (Stateless, no DB write required)
@router.post(
    "/calculate",
    response_model=AnalysisCalculateResponse,
    status_code=status.HTTP_200_OK,
)
def calculate_analysis(
    data: AnalysisCalculateRequest,
    current_user: User = Depends(get_current_user),
):
    metrics = calculate_investment_metrics(
        purchase_price=data.purchase_price,
        down_payment=data.down_payment,
        interest_rate=data.interest_rate,
        loan_tenure_years=data.loan_tenure_years,
        monthly_rent=data.monthly_rent,
        vacancy_rate=data.vacancy_rate,
        maintenance_monthly=data.maintenance_monthly,
        property_tax_annual=data.property_tax_annual,
        insurance_annual=data.insurance_annual,
        other_expenses_monthly=data.other_expenses_monthly,
    )

    projections_raw = generate_scenario_projections(
        purchase_price=data.purchase_price,
        down_payment=data.down_payment,
        interest_rate=data.interest_rate,
        loan_tenure_years=data.loan_tenure_years,
        monthly_rent=data.monthly_rent,
        annual_operating_expenses=metrics["annual_operating_expenses"],
        vacancy_rate=data.vacancy_rate,
        annual_appreciation_rate=data.annual_appreciation_rate,
        annual_rent_growth_rate=data.annual_rent_growth_rate,
        annual_expense_growth_rate=data.annual_expense_growth_rate,
    )

    projections = [ScenarioProjectionItem(**item) for item in projections_raw]

    return AnalysisCalculateResponse(
        **metrics,
        projections=projections,
    )


# 2. CREATE AND PERSIST AN INVESTMENT ANALYSIS
@router.post(
    "/",
    response_model=AnalysisResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_analysis(
    data: AnalysisCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify target property belongs to authenticated user
    property_obj = (
        db.query(Property)
        .filter(
            Property.id == data.property_id,
            Property.owner_id == current_user.id,
        )
        .first()
    )

    if not property_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found or access denied.",
        )

    # Calculate financial metrics
    metrics = calculate_investment_metrics(
        purchase_price=data.purchase_price,
        down_payment=data.down_payment,
        interest_rate=data.interest_rate,
        loan_tenure_years=data.loan_tenure_years,
        monthly_rent=data.monthly_rent,
        vacancy_rate=data.vacancy_rate,
        maintenance_monthly=data.maintenance_monthly,
        property_tax_annual=data.property_tax_annual,
        insurance_annual=data.insurance_annual,
        other_expenses_monthly=data.other_expenses_monthly,
    )

    new_analysis = InvestmentAnalysis(
        property_id=data.property_id,
        user_id=current_user.id,
        purchase_price=metrics["purchase_price"],
        down_payment=metrics["down_payment"],
        loan_amount=metrics["loan_amount"],
        interest_rate=metrics["interest_rate"],
        loan_tenure_years=metrics["loan_tenure_years"],
        monthly_rent=metrics["monthly_rent"],
        vacancy_rate=metrics["vacancy_rate"],
        maintenance_monthly=metrics["maintenance_monthly"],
        property_tax_annual=metrics["property_tax_annual"],
        insurance_annual=metrics["insurance_annual"],
        other_expenses_monthly=metrics["other_expenses_monthly"],
        annual_appreciation_rate=data.annual_appreciation_rate,
        annual_rent_growth_rate=data.annual_rent_growth_rate,
        annual_expense_growth_rate=data.annual_expense_growth_rate,
        monthly_emi=metrics["monthly_emi"],
        total_interest_payable=metrics["total_interest_payable"],
        total_loan_repayment=metrics["total_loan_repayment"],
        gross_rental_yield=metrics["gross_rental_yield"],
        rental_yield=metrics["gross_rental_yield"],
        net_operating_income=metrics["net_operating_income"],
        net_rental_yield=metrics["net_rental_yield"],
        cap_rate=metrics["cap_rate"],
        monthly_cash_flow=metrics["monthly_cash_flow"],
        annual_cash_flow=metrics["annual_cash_flow"],
        total_cash_invested=metrics["total_cash_invested"],
        cash_on_cash_return=metrics["cash_on_cash_return"],
        roi=metrics["roi"],
    )

    db.add(new_analysis)
    db.commit()
    db.refresh(new_analysis)

    return _attach_projections(new_analysis)


# 3. LIST ALL USER ANALYSES (Optionally filtered by property_id)
@router.get(
    "/",
    response_model=List[AnalysisResponse],
    status_code=status.HTTP_200_OK,
)
def list_analyses(
    property_id: Optional[int] = Query(default=None, description="Filter by property ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(InvestmentAnalysis).filter(
        InvestmentAnalysis.user_id == current_user.id
    )

    if property_id is not None:
        query = query.filter(InvestmentAnalysis.property_id == property_id)

    analyses = query.order_by(InvestmentAnalysis.created_at.desc()).all()
    return [_attach_projections(a) for a in analyses]


# 4. GET SINGLE ANALYSIS
@router.get(
    "/{analysis_id}",
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
)
def get_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    analysis = (
        db.query(InvestmentAnalysis)
        .filter(
            InvestmentAnalysis.id == analysis_id,
            InvestmentAnalysis.user_id == current_user.id,
        )
        .first()
    )

    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investment analysis not found or access denied.",
        )

    return _attach_projections(analysis)


# 5. UPDATE EXISTING ANALYSIS
@router.put(
    "/{analysis_id}",
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
)
def update_analysis(
    analysis_id: int,
    data: AnalysisUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    analysis = (
        db.query(InvestmentAnalysis)
        .filter(
            InvestmentAnalysis.id == analysis_id,
            InvestmentAnalysis.user_id == current_user.id,
        )
        .first()
    )

    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investment analysis not found or access denied.",
        )

    # Merge incoming updates with existing values
    update_data = data.model_dump(exclude_unset=True)

    purchase_price = update_data.get("purchase_price", analysis.purchase_price)
    down_payment = update_data.get("down_payment", analysis.down_payment)
    interest_rate = update_data.get("interest_rate", analysis.interest_rate)
    loan_tenure_years = update_data.get("loan_tenure_years", analysis.loan_tenure_years)
    monthly_rent = update_data.get("monthly_rent", analysis.monthly_rent)
    vacancy_rate = update_data.get("vacancy_rate", analysis.vacancy_rate)
    maintenance_monthly = update_data.get("maintenance_monthly", analysis.maintenance_monthly)
    property_tax_annual = update_data.get("property_tax_annual", analysis.property_tax_annual)
    insurance_annual = update_data.get("insurance_annual", analysis.insurance_annual)
    other_expenses_monthly = update_data.get("other_expenses_monthly", analysis.other_expenses_monthly)

    if "annual_appreciation_rate" in update_data:
        analysis.annual_appreciation_rate = update_data["annual_appreciation_rate"]
    if "annual_rent_growth_rate" in update_data:
        analysis.annual_rent_growth_rate = update_data["annual_rent_growth_rate"]
    if "annual_expense_growth_rate" in update_data:
        analysis.annual_expense_growth_rate = update_data["annual_expense_growth_rate"]

    # Recalculate metrics
    metrics = calculate_investment_metrics(
        purchase_price=purchase_price,
        down_payment=down_payment,
        interest_rate=interest_rate,
        loan_tenure_years=loan_tenure_years,
        monthly_rent=monthly_rent,
        vacancy_rate=vacancy_rate,
        maintenance_monthly=maintenance_monthly,
        property_tax_annual=property_tax_annual,
        insurance_annual=insurance_annual,
        other_expenses_monthly=other_expenses_monthly,
    )

    analysis.purchase_price = metrics["purchase_price"]
    analysis.down_payment = metrics["down_payment"]
    analysis.loan_amount = metrics["loan_amount"]
    analysis.interest_rate = metrics["interest_rate"]
    analysis.loan_tenure_years = metrics["loan_tenure_years"]
    analysis.monthly_rent = metrics["monthly_rent"]
    analysis.vacancy_rate = metrics["vacancy_rate"]
    analysis.maintenance_monthly = metrics["maintenance_monthly"]
    analysis.property_tax_annual = metrics["property_tax_annual"]
    analysis.insurance_annual = metrics["insurance_annual"]
    analysis.other_expenses_monthly = metrics["other_expenses_monthly"]

    analysis.monthly_emi = metrics["monthly_emi"]
    analysis.total_interest_payable = metrics["total_interest_payable"]
    analysis.total_loan_repayment = metrics["total_loan_repayment"]
    analysis.gross_rental_yield = metrics["gross_rental_yield"]
    analysis.rental_yield = metrics["gross_rental_yield"]
    analysis.net_operating_income = metrics["net_operating_income"]
    analysis.net_rental_yield = metrics["net_rental_yield"]
    analysis.cap_rate = metrics["cap_rate"]
    analysis.monthly_cash_flow = metrics["monthly_cash_flow"]
    analysis.annual_cash_flow = metrics["annual_cash_flow"]
    analysis.total_cash_invested = metrics["total_cash_invested"]
    analysis.cash_on_cash_return = metrics["cash_on_cash_return"]
    analysis.roi = metrics["roi"]

    db.commit()
    db.refresh(analysis)

    return _attach_projections(analysis)


# 6. DELETE ANALYSIS
@router.delete(
    "/{analysis_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    analysis = (
        db.query(InvestmentAnalysis)
        .filter(
            InvestmentAnalysis.id == analysis_id,
            InvestmentAnalysis.user_id == current_user.id,
        )
        .first()
    )

    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Investment analysis not found or access denied.",
        )

    db.delete(analysis)
    db.commit()

    return None
