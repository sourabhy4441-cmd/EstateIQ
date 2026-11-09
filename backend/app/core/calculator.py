"""
Financial Calculation Engine for Real Estate Investment Analytics.

Implements standard, transparent real estate financial formulas:
- Gross Rental Yield
- Net Operating Income (NOI)
- Net Rental Yield
- Capitalization Rate (Cap Rate)
- Reducing-balance Mortgage EMI & Amortization
- Monthly & Annual Cash Flow
- Cash-on-Cash Return
- Annual Return on Investment (ROI)
- Multi-Year Scenario Projections (1, 3, 5, 10 years)
"""

import math
from typing import Any, Dict, List


def calculate_mortgage_emi(
    principal: float,
    annual_interest_rate: float,
    tenure_years: int,
) -> Dict[str, float]:
    """
    Calculate reducing-balance loan EMI, total interest, and total payment.

    Formula:
        EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
        where:
            P = principal loan amount
            r = monthly interest rate (annual_rate / 12 / 100)
            n = tenure in months (tenure_years * 12)
    """
    principal = max(0.0, float(principal))
    annual_rate = max(0.0, float(annual_interest_rate))
    tenure_years = max(0, int(tenure_years))
    n = tenure_years * 12

    if principal <= 0.0 or n <= 0:
        return {
            "loan_amount": 0.0,
            "monthly_emi": 0.0,
            "total_interest_payable": 0.0,
            "total_loan_repayment": 0.0,
        }

    monthly_rate = annual_rate / (12.0 * 100.0)

    if monthly_rate == 0.0:
        emi = principal / n
        total_payment = principal
        total_interest = 0.0
    else:
        # Standard reducing-balance formula
        factor = math.pow(1.0 + monthly_rate, n)
        emi = principal * monthly_rate * factor / (factor - 1.0)
        total_payment = emi * n
        total_interest = max(0.0, total_payment - principal)

    return {
        "loan_amount": round(principal, 2),
        "monthly_emi": round(emi, 2),
        "total_interest_payable": round(total_interest, 2),
        "total_loan_repayment": round(total_payment, 2),
    }


def calculate_investment_metrics(
    purchase_price: float,
    down_payment: float,
    interest_rate: float,
    loan_tenure_years: int,
    monthly_rent: float,
    vacancy_rate: float = 0.0,
    maintenance_monthly: float = 0.0,
    property_tax_annual: float = 0.0,
    insurance_annual: float = 0.0,
    other_expenses_monthly: float = 0.0,
    market_value: float | None = None,
) -> Dict[str, Any]:
    """
    Calculate all core real estate investment metrics.
    Guarantees safe zero-denominator handling and precise financial breakdown.
    """
    purchase_price = max(0.0, float(purchase_price))
    down_payment = max(0.0, min(purchase_price, float(down_payment)))
    monthly_rent = max(0.0, float(monthly_rent))
    vacancy_rate = max(0.0, min(100.0, float(vacancy_rate)))
    maintenance_monthly = max(0.0, float(maintenance_monthly))
    property_tax_annual = max(0.0, float(property_tax_annual))
    insurance_annual = max(0.0, float(insurance_annual))
    other_expenses_monthly = max(0.0, float(other_expenses_monthly))

    # 1. Income Calculations
    annual_gross_rent = monthly_rent * 12.0
    vacancy_loss = annual_gross_rent * (vacancy_rate / 100.0)
    effective_gross_income = annual_gross_rent - vacancy_loss

    # 2. Operating Expense Calculations (Operating expenses exclude financing/EMI)
    annual_maintenance = maintenance_monthly * 12.0
    annual_other_expenses = other_expenses_monthly * 12.0
    annual_operating_expenses = (
        annual_maintenance
        + property_tax_annual
        + insurance_annual
        + annual_other_expenses
    )
    monthly_operating_expenses = annual_operating_expenses / 12.0

    # 3. Net Operating Income (NOI)
    # NOI = Effective Gross Income - Operating Expenses
    net_operating_income = effective_gross_income - annual_operating_expenses

    # 4. Gross Rental Yield
    # (Annual Gross Rental Income / Purchase Price) * 100
    gross_rental_yield = (
        (annual_gross_rent / purchase_price * 100.0)
        if purchase_price > 0.0
        else 0.0
    )

    # 5. Net Rental Yield
    # (Annual NOI / Purchase Price) * 100
    net_rental_yield = (
        (net_operating_income / purchase_price * 100.0)
        if purchase_price > 0.0
        else 0.0
    )

    # 6. Capitalization Rate (Cap Rate)
    # (Annual NOI / Property Market Value) * 100
    valuation_base = (
        market_value
        if market_value is not None and market_value > 0.0
        else purchase_price
    )
    cap_rate = (
        (net_operating_income / valuation_base * 100.0)
        if valuation_base > 0.0
        else 0.0
    )

    # 7. Financing / Loan Calculations
    loan_principal = max(0.0, purchase_price - down_payment)
    loan_info = calculate_mortgage_emi(
        principal=loan_principal,
        annual_interest_rate=interest_rate,
        tenure_years=loan_tenure_years,
    )
    monthly_emi = loan_info["monthly_emi"]
    annual_loan_payment = monthly_emi * 12.0

    # 8. Cash Flow
    # Annual Cash Flow = Annual NOI - Annual Loan Payment
    annual_cash_flow = net_operating_income - annual_loan_payment
    monthly_cash_flow = annual_cash_flow / 12.0

    # 9. Total Cash Invested
    # If no loan taken, total cash invested is full purchase price
    total_cash_invested = (
        down_payment if loan_principal > 0.0 else purchase_price
    )

    # 10. Cash-on-Cash Return
    # (Annual Pre-Tax Cash Flow / Total Cash Invested) * 100
    cash_on_cash_return = (
        (annual_cash_flow / total_cash_invested * 100.0)
        if total_cash_invested > 0.0
        else 0.0
    )

    # 11. Annual ROI
    # (Annual Net Return / Purchase Price) * 100
    roi = (
        (annual_cash_flow / purchase_price * 100.0)
        if purchase_price > 0.0
        else 0.0
    )

    return {
        "purchase_price": round(purchase_price, 2),
        "down_payment": round(down_payment, 2),
        "loan_amount": round(loan_principal, 2),
        "interest_rate": round(float(interest_rate), 2),
        "loan_tenure_years": int(loan_tenure_years),
        "monthly_rent": round(monthly_rent, 2),
        "vacancy_rate": round(vacancy_rate, 2),
        "vacancy_loss_annual": round(vacancy_loss, 2),
        "effective_gross_income": round(effective_gross_income, 2),
        "maintenance_monthly": round(maintenance_monthly, 2),
        "property_tax_annual": round(property_tax_annual, 2),
        "insurance_annual": round(insurance_annual, 2),
        "other_expenses_monthly": round(other_expenses_monthly, 2),
        "annual_gross_income": round(annual_gross_rent, 2),
        "annual_operating_expenses": round(annual_operating_expenses, 2),
        "monthly_operating_expenses": round(monthly_operating_expenses, 2),
        "net_operating_income": round(net_operating_income, 2),
        "gross_rental_yield": round(gross_rental_yield, 2),
        "net_rental_yield": round(net_rental_yield, 2),
        "cap_rate": round(cap_rate, 2),
        "monthly_emi": round(monthly_emi, 2),
        "total_interest_payable": loan_info["total_interest_payable"],
        "total_loan_repayment": loan_info["total_loan_repayment"],
        "monthly_cash_flow": round(monthly_cash_flow, 2),
        "annual_cash_flow": round(annual_cash_flow, 2),
        "total_cash_invested": round(total_cash_invested, 2),
        "cash_on_cash_return": round(cash_on_cash_return, 2),
        "roi": round(roi, 2),
    }


def calculate_remaining_balance(
    principal: float,
    annual_interest_rate: float,
    tenure_years: int,
    elapsed_years: int,
) -> float:
    """Calculate remaining loan principal after elapsed_years using standard amortization."""
    principal = max(0.0, float(principal))
    annual_rate = max(0.0, float(annual_interest_rate))
    total_months = tenure_years * 12
    elapsed_months = min(total_months, elapsed_years * 12)

    if principal <= 0.0 or total_months <= 0:
        return 0.0

    if elapsed_months >= total_months:
        return 0.0

    monthly_rate = annual_rate / (12.0 * 100.0)
    if monthly_rate == 0.0:
        # Straight-line principal reduction
        paid_principal = (principal / total_months) * elapsed_months
        return max(0.0, principal - paid_principal)

    factor_total = math.pow(1.0 + monthly_rate, total_months)
    factor_elapsed = math.pow(1.0 + monthly_rate, elapsed_months)

    balance = principal * (factor_total - factor_elapsed) / (factor_total - 1.0)
    return max(0.0, round(balance, 2))


def generate_scenario_projections(
    purchase_price: float,
    down_payment: float,
    interest_rate: float,
    loan_tenure_years: int,
    monthly_rent: float,
    annual_operating_expenses: float,
    vacancy_rate: float,
    annual_appreciation_rate: float = 5.0,
    annual_rent_growth_rate: float = 3.0,
    annual_expense_growth_rate: float = 3.0,
    projection_years: List[int] | None = None,
) -> List[Dict[str, Any]]:
    """
    Project multi-year investment growth for 1, 3, 5, and 10 years.
    Returns projections of property value, rent, expenses, NOI, cash flow, and equity.
    """
    if projection_years is None:
        projection_years = [1, 3, 5, 10]

    purchase_price = max(0.0, float(purchase_price))
    down_payment = max(0.0, min(purchase_price, float(down_payment)))
    loan_principal = max(0.0, purchase_price - down_payment)

    loan_info = calculate_mortgage_emi(
        principal=loan_principal,
        annual_interest_rate=interest_rate,
        tenure_years=loan_tenure_years,
    )
    monthly_emi = loan_info["monthly_emi"]
    base_annual_rent = monthly_rent * 12.0

    results = []
    cumulative_cash_flow = 0.0
    prev_year = 0

    # Ensure sorted unique years
    sorted_years = sorted(list(set(projection_years)))

    # Compute year-by-year cash flows for accurate cumulative integration
    max_year = max(sorted_years) if sorted_years else 10
    year_by_year_cash_flows = {}

    for y in range(1, max_year + 1):
        y_rent = base_annual_rent * math.pow(
            1.0 + annual_rent_growth_rate / 100.0, y
        )
        y_vacancy = y_rent * (vacancy_rate / 100.0)
        y_effective_rent = y_rent - y_vacancy
        y_expenses = annual_operating_expenses * math.pow(
            1.0 + annual_expense_growth_rate / 100.0, y
        )
        y_noi = y_effective_rent - y_expenses
        y_emi_payment = (monthly_emi * 12.0) if y <= loan_tenure_years else 0.0
        y_cf = y_noi - y_emi_payment
        year_by_year_cash_flows[y] = y_cf

    for year in sorted_years:
        projected_property_value = purchase_price * math.pow(
            1.0 + annual_appreciation_rate / 100.0, year
        )
        projected_annual_rent = base_annual_rent * math.pow(
            1.0 + annual_rent_growth_rate / 100.0, year
        )
        projected_expenses = annual_operating_expenses * math.pow(
            1.0 + annual_expense_growth_rate / 100.0, year
        )
        projected_vacancy = projected_annual_rent * (vacancy_rate / 100.0)
        projected_noi = projected_annual_rent - projected_vacancy - projected_expenses

        # Loan remaining balance & active payment
        remaining_loan = calculate_remaining_balance(
            principal=loan_principal,
            annual_interest_rate=interest_rate,
            tenure_years=loan_tenure_years,
            elapsed_years=year,
        )
        projected_annual_cash_flow = year_by_year_cash_flows.get(year, 0.0)

        # Cumulative cash flow up to this year
        cumulative_cf = sum(
            year_by_year_cash_flows.get(y, 0.0) for y in range(1, year + 1)
        )

        projected_equity = max(0.0, projected_property_value - remaining_loan)
        total_wealth_created = projected_equity + cumulative_cf - (
            down_payment if loan_principal > 0 else purchase_price
        )

        results.append({
            "year": year,
            "projected_property_value": round(projected_property_value, 2),
            "projected_annual_rent": round(projected_annual_rent, 2),
            "projected_operating_expenses": round(projected_expenses, 2),
            "projected_noi": round(projected_noi, 2),
            "projected_annual_cash_flow": round(projected_annual_cash_flow, 2),
            "cumulative_cash_flow": round(cumulative_cf, 2),
            "remaining_loan_balance": round(remaining_loan, 2),
            "projected_equity": round(projected_equity, 2),
            "total_wealth_created": round(total_wealth_created, 2),
        })

    return results
