from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.property import Property
from app.models.analysis import InvestmentAnalysis
from app.models.ai import AIEvaluation
from app.models.user import User
from app.api.routes.auth import get_current_user
from app.core.calculator import calculate_investment_metrics, generate_scenario_projections
from app.core.pdf_generator import generate_investment_report_pdf
from app.schemas.report import ReportDataResponse
from app.schemas.property import PropertyResponse

router = APIRouter(prefix="/reports", tags=["investment-reports"])


def _get_property_and_metrics(
    property_id: int,
    db: Session,
    current_user: User,
):
    """Safely retrieves property, verified ownership, metrics, projections, and AI audit."""
    prop = (
        db.query(Property)
        .filter(Property.id == property_id, Property.owner_id == current_user.id)
        .first()
    )
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found or access denied.",
        )

    # Latest saved analysis if present
    analysis = (
        db.query(InvestmentAnalysis)
        .filter(
            InvestmentAnalysis.property_id == prop.id,
            InvestmentAnalysis.user_id == current_user.id,
        )
        .order_by(InvestmentAnalysis.created_at.desc())
        .first()
    )

    if analysis:
        metrics = {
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
            "annual_gross_income": analysis.monthly_rent * 12.0,
            "annual_operating_expenses": (
                (analysis.maintenance_monthly * 12.0)
                + analysis.property_tax_annual
                + analysis.insurance_annual
                + (analysis.other_expenses_monthly * 12.0)
            ),
            "net_operating_income": analysis.net_operating_income,
            "gross_rental_yield": analysis.gross_rental_yield,
            "net_rental_yield": analysis.net_rental_yield,
            "cap_rate": analysis.cap_rate,
            "monthly_emi": analysis.monthly_emi,
            "total_interest_payable": analysis.total_interest_payable,
            "total_loan_repayment": analysis.total_loan_repayment,
            "monthly_cash_flow": analysis.monthly_cash_flow,
            "annual_cash_flow": analysis.annual_cash_flow,
            "total_cash_invested": analysis.total_cash_invested,
            "cash_on_cash_return": analysis.cash_on_cash_return,
            "roi": analysis.roi,
        }
    else:
        # Prudent baseline if no manual analysis saved yet
        price = prop.price
        rent = prop.expected_rent or (price * 0.0035)
        metrics = calculate_investment_metrics(
            purchase_price=price,
            down_payment=price * 0.20,
            interest_rate=8.5,
            loan_tenure_years=20,
            monthly_rent=rent,
            vacancy_rate=5.0,
            maintenance_monthly=max(1000.0, price * 0.0003),
            property_tax_annual=max(5000.0, price * 0.0015),
            insurance_annual=max(3000.0, price * 0.0008),
            other_expenses_monthly=500.0,
        )

    # 1, 3, 5, 10 Year Projections
    projections = generate_scenario_projections(
        purchase_price=metrics["purchase_price"],
        down_payment=metrics["down_payment"],
        interest_rate=metrics["interest_rate"],
        loan_tenure_years=metrics["loan_tenure_years"],
        monthly_rent=metrics["monthly_rent"],
        annual_operating_expenses=metrics.get("annual_operating_expenses", 0.0),
        vacancy_rate=metrics.get("vacancy_rate", 5.0),
        annual_appreciation_rate=5.0,
        annual_rent_growth_rate=3.0,
        annual_expense_growth_rate=3.0,
    )

    # Latest AI evaluation if exists
    ai_eval = (
        db.query(AIEvaluation)
        .filter(
            AIEvaluation.property_id == prop.id,
            AIEvaluation.user_id == current_user.id,
        )
        .order_by(AIEvaluation.created_at.desc())
        .first()
    )

    ai_data = None
    if ai_eval:
        ai_data = {
            "verdict": ai_eval.verdict,
            "attractiveness_score": ai_eval.attractiveness_score,
            "summary": ai_eval.summary,
            "strengths": ai_eval.strengths,
            "weaknesses": ai_eval.weaknesses,
            "risks": ai_eval.risks,
            "suggested_next_steps": ai_eval.suggested_next_steps,
        }

    return prop, metrics, projections, ai_data


# 1. DOWNLOAD PDF REPORT
@router.get("/{property_id}/pdf")
def download_pdf_report(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    prop, metrics, projections, ai_data = _get_property_and_metrics(property_id, db, current_user)

    prop_dict = {
        "id": prop.id,
        "title": prop.title,
        "city": prop.city,
        "property_type": prop.property_type,
        "area": prop.area,
        "price": prop.price,
        "expected_rent": prop.expected_rent,
    }

    pdf_bytes = generate_investment_report_pdf(
        property_data=prop_dict,
        financial_metrics=metrics,
        projections=projections,
        ai_evaluation=ai_data,
        user_email=current_user.email,
    )

    filename = f"EstateIQ_Investment_Report_Prop_{prop.id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "Content-Type": "application/pdf",
        },
    )


# 2. GET REPORT JSON DATA (For Interactive & Print Views)
@router.get("/{property_id}/data", response_model=ReportDataResponse)
def get_report_data(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    prop, metrics, projections, ai_data = _get_property_and_metrics(property_id, db, current_user)

    return ReportDataResponse(
        property=PropertyResponse.model_validate(prop),
        metrics=metrics,
        projections=projections,
        ai_evaluation=ai_data,
        generated_at=datetime.now(),
        report_title=f"EstateIQ Investment Analysis: {prop.title}",
        user_email=current_user.email,
    )
