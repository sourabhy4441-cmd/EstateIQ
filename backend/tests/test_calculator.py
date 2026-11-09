import pytest
from app.core.calculator import (
    calculate_mortgage_emi,
    calculate_investment_metrics,
    calculate_remaining_balance,
    generate_scenario_projections,
)


def test_mortgage_emi_standard_case():
    """
    Standard mortgage test case:
    Principal: 50,00,000 (50 Lakhs)
    Annual Interest Rate: 8.5%
    Tenure: 20 years (240 months)
    """
    result = calculate_mortgage_emi(
        principal=5000000,
        annual_interest_rate=8.5,
        tenure_years=20,
    )

    # Monthly EMI for 50L @ 8.5% for 20y should be ~43,391
    assert 43000 < result["monthly_emi"] < 44000
    assert result["total_loan_repayment"] > 5000000
    assert result["total_interest_payable"] > 0
    assert round(result["total_loan_repayment"] - 5000000, 2) == result["total_interest_payable"]


def test_mortgage_emi_zero_interest():
    """Zero interest rate should divide principal evenly across tenure months."""
    result = calculate_mortgage_emi(
        principal=2400000,
        annual_interest_rate=0.0,
        tenure_years=20,  # 240 months
    )

    assert result["monthly_emi"] == 10000.0
    assert result["total_interest_payable"] == 0.0
    assert result["total_loan_repayment"] == 2400000.0


def test_mortgage_emi_zero_principal_or_tenure():
    """Zero principal or zero tenure should return zero EMI safely."""
    res1 = calculate_mortgage_emi(principal=0, annual_interest_rate=8.5, tenure_years=20)
    assert res1["monthly_emi"] == 0.0
    assert res1["total_loan_repayment"] == 0.0

    res2 = calculate_mortgage_emi(principal=5000000, annual_interest_rate=8.5, tenure_years=0)
    assert res2["monthly_emi"] == 0.0


def test_investment_metrics_comprehensive():
    """
    Test standard property investment calculation:
    Purchase Price: 60,00,000
    Down Payment: 12,00,000 (Loan = 48,00,000)
    Interest Rate: 8.5%, 20 Years
    Monthly Rent: 25,000 (Gross annual = 3,00,000)
    Vacancy Rate: 5% (Vacancy loss = 15,000, EGI = 2,85,000)
    Maintenance: 2,000/mo (Annual = 24,000)
    Property Tax: 10,000/yr
    Insurance: 6,000/yr
    Other expenses: 1,000/mo (Annual = 12,000)
    Total Operating Expenses = 24k + 10k + 6k + 12k = 52,000/yr
    Annual NOI = 2,85,000 - 52,000 = 2,33,000
    """
    metrics = calculate_investment_metrics(
        purchase_price=6000000,
        down_payment=1200000,
        interest_rate=8.5,
        loan_tenure_years=20,
        monthly_rent=25000,
        vacancy_rate=5.0,
        maintenance_monthly=2000,
        property_tax_annual=10000,
        insurance_annual=6000,
        other_expenses_monthly=1000,
    )

    # Gross Rental Yield = (300,000 / 6,000,000) * 100 = 5.0%
    assert metrics["gross_rental_yield"] == 5.0

    # Annual Operating Expenses = 52,000
    assert metrics["annual_operating_expenses"] == 52000.0

    # Effective Gross Income = 300,000 - 15,000 = 285,000
    assert metrics["effective_gross_income"] == 285000.0

    # NOI = 285,000 - 52,000 = 233,000
    assert metrics["net_operating_income"] == 233000.0

    # Net Rental Yield = (233,000 / 6,000,000) * 100 = 3.88%
    assert round(metrics["net_rental_yield"], 2) == 3.88

    # Cap Rate should match Net Rental Yield when valuation equals purchase price
    assert metrics["cap_rate"] == metrics["net_rental_yield"]

    # Loan Principal = 48,00,000
    assert metrics["loan_amount"] == 4800000.0

    # Cash flow: NOI - Annual EMI
    annual_emi = metrics["monthly_emi"] * 12.0
    expected_annual_cf = round(233000.0 - annual_emi, 2)
    assert metrics["annual_cash_flow"] == expected_annual_cf
    assert metrics["monthly_cash_flow"] == round(expected_annual_cf / 12.0, 2)

    # Cash on Cash Return = (Annual Cash Flow / Total Cash Invested) * 100
    expected_coc = round((expected_annual_cf / 1200000.0) * 100.0, 2)
    assert metrics["cash_on_cash_return"] == expected_coc


def test_zero_denominator_safeguards():
    """Verify that zero purchase price, zero rent, or zero investment never causes ZeroDivisionError."""
    metrics = calculate_investment_metrics(
        purchase_price=0.0,
        down_payment=0.0,
        interest_rate=0.0,
        loan_tenure_years=0,
        monthly_rent=0.0,
        vacancy_rate=0.0,
    )

    assert metrics["gross_rental_yield"] == 0.0
    assert metrics["net_rental_yield"] == 0.0
    assert metrics["cap_rate"] == 0.0
    assert metrics["monthly_emi"] == 0.0
    assert metrics["monthly_cash_flow"] == 0.0
    assert metrics["cash_on_cash_return"] == 0.0
    assert metrics["roi"] == 0.0


def test_scenario_projections():
    """Verify 1, 3, 5, 10 year multi-year compounding scenario projection calculations."""
    projections = generate_scenario_projections(
        purchase_price=5000000,
        down_payment=1000000,
        interest_rate=8.5,
        loan_tenure_years=20,
        monthly_rent=25000,
        annual_operating_expenses=40000,
        vacancy_rate=5.0,
        annual_appreciation_rate=6.0,
        annual_rent_growth_rate=4.0,
        annual_expense_growth_rate=3.0,
        projection_years=[1, 3, 5, 10],
    )

    assert len(projections) == 4
    years = [p["year"] for p in projections]
    assert years == [1, 3, 5, 10]

    # Property value should strictly appreciate with positive appreciation rate
    values = [p["projected_property_value"] for p in projections]
    assert values[0] < values[1] < values[2] < values[3]
    assert values[0] == round(5000000 * 1.06, 2)

    # Remaining loan balance should decrease over time
    loan_balances = [p["remaining_loan_balance"] for p in projections]
    assert loan_balances[0] > loan_balances[1] > loan_balances[2] > loan_balances[3]

    # Equity should increase over time
    equities = [p["projected_equity"] for p in projections]
    assert equities[0] < equities[1] < equities[2] < equities[3]
