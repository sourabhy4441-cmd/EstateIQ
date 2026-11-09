from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.property import Property
from app.models.analysis import InvestmentAnalysis
from app.models.ai import AIEvaluation, AIComparison, AIAdvisorChatMessage
from app.models.user import User
from app.api.routes.auth import get_current_user
from app.core.calculator import calculate_investment_metrics
from app.core.ai_service import ai_service
from app.core.limiter import ai_limiter
from app.core.config import settings
from app.schemas.ai import (
    PropertyEvaluationRequest,
    PropertyEvaluationResponse,
    PropertyComparisonRequest,
    PropertyComparisonResponse,
    AdvisorChatRequest,
    AdvisorChatResponse,
    AIStatusResponse,
)

router = APIRouter(prefix="/ai", tags=["ai-advisor"])


def _extract_property_dict(prop: Property) -> dict:
    return {
        "id": prop.id,
        "title": prop.title,
        "city": prop.city,
        "property_type": prop.property_type,
        "price": prop.price,
        "area": prop.area,
        "expected_rent": prop.expected_rent,
    }


def _get_or_compute_metrics(prop: Property, analysis: Optional[InvestmentAnalysis]) -> dict:
    if analysis:
        return {
            "purchase_price": analysis.purchase_price,
            "down_payment": analysis.down_payment,
            "loan_amount": analysis.loan_amount,
            "interest_rate": analysis.interest_rate,
            "loan_tenure_years": analysis.loan_tenure_years,
            "monthly_rent": analysis.monthly_rent,
            "vacancy_rate": analysis.vacancy_rate,
            "annual_gross_income": analysis.monthly_rent * 12.0,
            "annual_operating_expenses": (
                (analysis.maintenance_monthly * 12.0)
                + analysis.property_tax_annual
                + analysis.insurance_annual
                + (analysis.other_expenses_monthly * 12.0)
            ),
            "monthly_operating_expenses": (
                (analysis.maintenance_monthly * 12.0)
                + analysis.property_tax_annual
                + analysis.insurance_annual
                + (analysis.other_expenses_monthly * 12.0)
            ) / 12.0,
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

    # Default prudent real estate assumptions if no manual analysis saved yet
    price = prop.price
    rent = prop.expected_rent or (price * 0.0035)  # 0.35% monthly benchmark if zero
    down = price * 0.20
    return calculate_investment_metrics(
        purchase_price=price,
        down_payment=down,
        interest_rate=8.5,
        loan_tenure_years=20,
        monthly_rent=rent,
        vacancy_rate=5.0,
        maintenance_monthly=max(1000.0, price * 0.0003),
        property_tax_annual=max(5000.0, price * 0.0015),
        insurance_annual=max(3000.0, price * 0.0008),
        other_expenses_monthly=500.0,
    )


# 1. AI STATUS & CONFIGURATION
@router.get("/status", response_model=AIStatusResponse)
def get_ai_status(current_user: User = Depends(get_current_user)):
    return AIStatusResponse(
        active_provider=ai_service.get_active_provider_name(),
        model=settings.ai_model,
        gemini_configured=bool(settings.gemini_api_key),
        openai_configured=bool(settings.openai_api_key),
    )


# 2. EVALUATE PROPERTY
@router.post("/evaluate", response_model=PropertyEvaluationResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(ai_limiter)])
async def evaluate_property(
    data: PropertyEvaluationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify property ownership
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

    # Find associated analysis if specified or available
    analysis = None
    if data.analysis_id:
        analysis = (
            db.query(InvestmentAnalysis)
            .filter(
                InvestmentAnalysis.id == data.analysis_id,
                InvestmentAnalysis.user_id == current_user.id,
            )
            .first()
        )
    else:
        analysis = (
            db.query(InvestmentAnalysis)
            .filter(
                InvestmentAnalysis.property_id == prop.id,
                InvestmentAnalysis.user_id == current_user.id,
            )
            .order_by(InvestmentAnalysis.created_at.desc())
            .first()
        )

    # Compute ground-truth metrics
    prop_dict = _extract_property_dict(prop)
    metrics = _get_or_compute_metrics(prop, analysis)

    # Invoke AI Service
    eval_result = await ai_service.evaluate_property(
        property_data=prop_dict,
        financial_metrics=metrics,
        user_notes=data.user_notes,
    )

    # Persist in DB
    new_eval = AIEvaluation(
        property_id=prop.id,
        user_id=current_user.id,
        analysis_id=analysis.id if analysis else None,
        verdict=eval_result.verdict,
        attractiveness_score=eval_result.attractiveness_score,
        summary=eval_result.summary,
        strengths=eval_result.strengths,
        weaknesses=eval_result.weaknesses,
        risks=eval_result.risks,
        missing_information=eval_result.missing_information,
        suggested_next_steps=eval_result.suggested_next_steps,
        provider=eval_result.provider,
        financial_metrics=metrics,
    )

    db.add(new_eval)
    db.commit()
    db.refresh(new_eval)

    return new_eval


# 3. LIST SAVED EVALUATIONS
@router.get("/evaluations", response_model=List[PropertyEvaluationResponse])
def list_evaluations(
    property_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(AIEvaluation).filter(AIEvaluation.user_id == current_user.id)
    if property_id is not None:
        query = query.filter(AIEvaluation.property_id == property_id)

    return query.order_by(AIEvaluation.created_at.desc()).all()


# 4. GET SINGLE EVALUATION
@router.get("/evaluations/{eval_id}", response_model=PropertyEvaluationResponse)
def get_evaluation(
    eval_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evaluation = (
        db.query(AIEvaluation)
        .filter(AIEvaluation.id == eval_id, AIEvaluation.user_id == current_user.id)
        .first()
    )
    if not evaluation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evaluation record not found or access denied.",
        )
    return evaluation


# 5. DELETE EVALUATION
@router.delete("/evaluations/{eval_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_evaluation(
    eval_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evaluation = (
        db.query(AIEvaluation)
        .filter(AIEvaluation.id == eval_id, AIEvaluation.user_id == current_user.id)
        .first()
    )
    if not evaluation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evaluation record not found or access denied.",
        )
    db.delete(evaluation)
    db.commit()
    return None


# 6. COMPARE PROPERTIES
@router.post("/compare", response_model=PropertyComparisonResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(ai_limiter)])
async def compare_properties(
    data: PropertyComparisonRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    unique_ids = list(set(data.property_ids))
    if len(unique_ids) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please specify at least 2 distinct properties to compare.",
        )

    # Strictly verify ownership of all properties
    props = (
        db.query(Property)
        .filter(Property.id.in_(unique_ids), Property.owner_id == current_user.id)
        .all()
    )

    if len(props) != len(unique_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or more specified properties were not found or access is denied.",
        )

    properties_data = []
    metrics_data = []

    for prop in props:
        analysis = (
            db.query(InvestmentAnalysis)
            .filter(InvestmentAnalysis.property_id == prop.id, InvestmentAnalysis.user_id == current_user.id)
            .order_by(InvestmentAnalysis.created_at.desc())
            .first()
        )
        properties_data.append(_extract_property_dict(prop))
        metrics_data.append(_get_or_compute_metrics(prop, analysis))

    # Invoke AI Service
    comp_result = await ai_service.compare_properties(properties_data, metrics_data)

    new_comp = AIComparison(
        user_id=current_user.id,
        property_ids=unique_ids,
        winner_property_id=comp_result.winner_property_id,
        comparison_summary=comp_result.comparison_summary,
        property_rankings=[r.model_dump() for r in comp_result.property_rankings],
        key_takeaways=comp_result.key_takeaways,
        provider=comp_result.provider,
    )

    db.add(new_comp)
    db.commit()
    db.refresh(new_comp)

    return new_comp


# 7. LIST SAVED COMPARISONS
@router.get("/comparisons", response_model=List[PropertyComparisonResponse])
def list_comparisons(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(AIComparison)
        .filter(AIComparison.user_id == current_user.id)
        .order_by(AIComparison.created_at.desc())
        .all()
    )


# 8. ADVISOR CHAT (PORTFOLIO GROUNDED Q&A)
@router.post("/chat", response_model=AdvisorChatResponse, dependencies=[Depends(ai_limiter)])
async def chat_with_advisor(
    data: AdvisorChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Retrieve user's properties
    user_props = (
        db.query(Property)
        .filter(Property.owner_id == current_user.id)
        .all()
    )
    user_props_dict = [_extract_property_dict(p) for p in user_props]

    context_prop = None
    context_metrics = None

    if data.property_id:
        prop = next((p for p in user_props if p.id == data.property_id), None)
        if not prop:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Context property not found or access denied.",
            )
        analysis = (
            db.query(InvestmentAnalysis)
            .filter(InvestmentAnalysis.property_id == prop.id, InvestmentAnalysis.user_id == current_user.id)
            .order_by(InvestmentAnalysis.created_at.desc())
            .first()
        )
        context_prop = _extract_property_dict(prop)
        context_metrics = _get_or_compute_metrics(prop, analysis)

    result = await ai_service.ask_assistant(
        question=data.question,
        user_properties=user_props_dict,
        context_property=context_prop,
        context_metrics=context_metrics,
    )

    # Persist chat message
    chat_record = AIAdvisorChatMessage(
        user_id=current_user.id,
        property_id=data.property_id,
        question=data.question,
        answer=result.answer,
        provider=result.provider,
    )
    db.add(chat_record)
    db.commit()
    db.refresh(chat_record)

    return AdvisorChatResponse(
        id=chat_record.id,
        question=chat_record.question,
        answer=chat_record.answer,
        property_id=chat_record.property_id,
        provider=chat_record.provider,
        created_at=chat_record.created_at,
    )


# 9. GET CHAT HISTORY
@router.get("/chat/history", response_model=List[AdvisorChatResponse])
def get_chat_history(
    property_id: Optional[int] = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(AIAdvisorChatMessage).filter(AIAdvisorChatMessage.user_id == current_user.id)
    if property_id is not None:
        query = query.filter(AIAdvisorChatMessage.property_id == property_id)

    return query.order_by(AIAdvisorChatMessage.created_at.desc()).limit(limit).all()
