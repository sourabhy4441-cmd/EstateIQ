"""
PDF Investment Report Generator using ReportLab.

Produces professional, branded real estate investment reports with:
- EstateIQ Header & Metadata
- Property Particulars
- Financial Assumptions & Amortization Breakdown
- Investment Performance Matrix (Yields, NOI, Cash Flow, ROI, CoC)
- 10-Year Growth Scenario Projections
- AI Risk Audit & Investment Verdict
- Compliance & Financial Disclaimers
"""

import io
from datetime import datetime
from typing import Any, Dict, List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    HRFlowable,
)


def format_currency_inr(val: float) -> str:
    """Format currency in Indian Rupee representation without non-ASCII glyphs to guarantee PDF font safety."""
    return f"Rs. {round(val):,}"


def generate_investment_report_pdf(
    property_data: Dict[str, Any],
    financial_metrics: Dict[str, Any],
    projections: Optional[List[Dict[str, Any]]] = None,
    ai_evaluation: Optional[Dict[str, Any]] = None,
    user_email: str = "Investor",
) -> bytes:
    """Generates an in-memory PDF investment report and returns raw bytes."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36,
    )

    styles = getSampleStyleSheet()

    # Custom Clean Styles
    brand_style = ParagraphStyle(
        "BrandHeader",
        parent=styles["Normal"],
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        fontName="Helvetica-Bold",
    )
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Normal"],
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#2563eb"),
        fontName="Helvetica-Bold",
    )
    section_heading = ParagraphStyle(
        "SectionHeading",
        parent=styles["Normal"],
        fontSize=12,
        leading=15,
        textColor=colors.HexColor("#0f172a"),
        fontName="Helvetica-Bold",
    )
    body_style = ParagraphStyle(
        "ReportBody",
        parent=styles["Normal"],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#334155"),
        fontName="Helvetica",
    )
    body_bold = ParagraphStyle(
        "ReportBodyBold",
        parent=styles["Normal"],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#0f172a"),
        fontName="Helvetica-Bold",
    )
    disclaimer_style = ParagraphStyle(
        "Disclaimer",
        parent=styles["Normal"],
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#64748b"),
        fontName="Helvetica-Oblique",
    )

    story = []

    # 1. Header & Branding
    header_data = [
        [
            Paragraph("Estate<b>IQ</b>", brand_style),
            Paragraph(
                f"Generated on: {datetime.now().strftime('%d %b %Y, %H:%M')}<br/>Prepared for: {user_email}",
                ParagraphStyle("HeaderMeta", parent=body_style, alignment=2, textColor=colors.HexColor("#64748b")),
            ),
        ]
    ]
    header_table = Table(header_data, colWidths=[200, 320])
    header_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(header_table)
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#2563eb"), spaceAfter=10, spaceBefore=4))

    # 2. Property Overview
    prop_title = property_data.get("title", "Investment Property")
    prop_city = property_data.get("city", "N/A")
    prop_type = property_data.get("property_type", "Residential")
    prop_area = property_data.get("area", 0)

    story.append(Paragraph(f"Real Estate Investment Analysis: {prop_title}", title_style))
    story.append(Spacer(1, 4))
    story.append(Paragraph(f"Location: <b>{prop_city}</b> | Asset Type: <b>{prop_type}</b> | Built-up Area: <b>{prop_area} sq.ft.</b>", body_style))
    story.append(Spacer(1, 10))

    # 3. Key Financial Performance Matrix Table
    story.append(Paragraph("1. Core Financial Performance Indicators", section_heading))
    story.append(Spacer(1, 6))

    purchase_price = financial_metrics.get("purchase_price", 0.0)
    monthly_rent = financial_metrics.get("monthly_rent", 0.0)
    gross_yield = financial_metrics.get("gross_rental_yield", 0.0)
    net_yield = financial_metrics.get("net_rental_yield", 0.0)
    cap_rate = financial_metrics.get("cap_rate", 0.0)
    monthly_cf = financial_metrics.get("monthly_cash_flow", 0.0)
    annual_cf = financial_metrics.get("annual_cash_flow", 0.0)
    noi = financial_metrics.get("net_operating_income", 0.0)
    coc_return = financial_metrics.get("cash_on_cash_return", 0.0)
    roi = financial_metrics.get("roi", 0.0)
    emi = financial_metrics.get("monthly_emi", 0.0)
    loan_amount = financial_metrics.get("loan_amount", 0.0)

    kpi_matrix = [
        [
            Paragraph("Purchase Price", body_style),
            Paragraph(format_currency_inr(purchase_price), body_bold),
            Paragraph("Gross Rental Yield", body_style),
            Paragraph(f"{gross_yield:.2f}%", body_bold),
        ],
        [
            Paragraph("Monthly Rent", body_style),
            Paragraph(format_currency_inr(monthly_rent), body_bold),
            Paragraph("Net Rental Yield", body_style),
            Paragraph(f"{net_yield:.2f}%", body_bold),
        ],
        [
            Paragraph("Net Operating Income (NOI)", body_style),
            Paragraph(f"{format_currency_inr(noi)}/yr", body_bold),
            Paragraph("Capitalization Rate (Cap Rate)", body_style),
            Paragraph(f"{cap_rate:.2f}%", body_bold),
        ],
        [
            Paragraph("Monthly Pre-Tax Cash Flow", body_style),
            Paragraph(format_currency_inr(monthly_cf), body_bold),
            Paragraph("Cash-on-Cash Return", body_style),
            Paragraph(f"{coc_return:.2f}%", body_bold),
        ],
        [
            Paragraph("Annual Cash Flow", body_style),
            Paragraph(format_currency_inr(annual_cf), body_bold),
            Paragraph("Annual ROI", body_style),
            Paragraph(f"{roi:.2f}%", body_bold),
        ],
    ]

    kpi_table = Table(kpi_matrix, colWidths=[130, 130, 130, 130])
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("PADDING", (0, 0), (-1, -1), 5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(kpi_table)
    story.append(Spacer(1, 10))

    # 4. Financing & Operating Assumptions Table
    story.append(Paragraph("2. Financing & Operating Expense Breakdown", section_heading))
    story.append(Spacer(1, 6))

    down_payment = financial_metrics.get("down_payment", 0.0)
    interest_rate = financial_metrics.get("interest_rate", 0.0)
    tenure_years = financial_metrics.get("loan_tenure_years", 0)
    vacancy_rate = financial_metrics.get("vacancy_rate", 0.0)
    maint_monthly = financial_metrics.get("maintenance_monthly", 0.0)
    tax_annual = financial_metrics.get("property_tax_annual", 0.0)
    ins_annual = financial_metrics.get("insurance_annual", 0.0)
    other_monthly = financial_metrics.get("other_expenses_monthly", 0.0)
    total_interest = financial_metrics.get("total_interest_payable", 0.0)
    total_repayment = financial_metrics.get("total_loan_repayment", 0.0)

    assumptions_data = [
        [
            Paragraph("Down Payment", body_style),
            Paragraph(format_currency_inr(down_payment), body_style),
            Paragraph("Monthly Maintenance", body_style),
            Paragraph(f"{format_currency_inr(maint_monthly)}/mo", body_style),
        ],
        [
            Paragraph("Loan Principal", body_style),
            Paragraph(format_currency_inr(loan_amount), body_style),
            Paragraph("Property Tax (Annual)", body_style),
            Paragraph(f"{format_currency_inr(tax_annual)}/yr", body_style),
        ],
        [
            Paragraph("Interest Rate & Tenure", body_style),
            Paragraph(f"{interest_rate}% for {tenure_years} yrs", body_style),
            Paragraph("Property Insurance (Annual)", body_style),
            Paragraph(f"{format_currency_inr(ins_annual)}/yr", body_style),
        ],
        [
            Paragraph("Monthly EMI", body_style),
            Paragraph(f"{format_currency_inr(emi)}/mo", body_bold),
            Paragraph("Vacancy Rate Allowance", body_style),
            Paragraph(f"{vacancy_rate}%", body_style),
        ],
        [
            Paragraph("Total Interest Payable", body_style),
            Paragraph(format_currency_inr(total_interest), body_style),
            Paragraph("Total Repayment (P+I)", body_style),
            Paragraph(format_currency_inr(total_repayment), body_style),
        ],
    ]

    assumptions_table = Table(assumptions_data, colWidths=[130, 130, 130, 130])
    assumptions_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(assumptions_table)
    story.append(Spacer(1, 10))

    # 5. Multi-Year Projections Table (if provided)
    if projections and len(projections) > 0:
        story.append(Paragraph("3. Multi-Year Growth & Equity Amortization Projections", section_heading))
        story.append(Spacer(1, 6))

        proj_headers = [
            Paragraph("<b>Timeline</b>", body_style),
            Paragraph("<b>Asset Value</b>", body_style),
            Paragraph("<b>Annual Rent</b>", body_style),
            Paragraph("<b>Annual NOI</b>", body_style),
            Paragraph("<b>Annual Cash Flow</b>", body_style),
            Paragraph("<b>Loan Balance</b>", body_style),
            Paragraph("<b>Net Equity</b>", body_style),
        ]
        proj_rows = [proj_headers]

        for p in projections:
            proj_rows.append([
                Paragraph(f"Year {p.get('year', 0)}", body_style),
                Paragraph(format_currency_inr(p.get("projected_property_value", 0)), body_style),
                Paragraph(format_currency_inr(p.get("projected_annual_rent", 0)), body_style),
                Paragraph(format_currency_inr(p.get("projected_noi", 0)), body_style),
                Paragraph(format_currency_inr(p.get("projected_annual_cash_flow", 0)), body_style),
                Paragraph(format_currency_inr(p.get("remaining_loan_balance", 0)), body_style),
                Paragraph(format_currency_inr(p.get("projected_equity", 0)), body_bold),
            ])

        proj_table = Table(proj_rows, colWidths=[65, 80, 75, 75, 75, 75, 75])
        proj_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("PADDING", (0, 0), (-1, -1), 4),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        story.append(proj_table)
        story.append(Spacer(1, 10))

    # 6. AI Assessment & Risk Audit (if available)
    if ai_evaluation:
        verdict = ai_evaluation.get("verdict", "Evaluated")
        score = ai_evaluation.get("attractiveness_score", 50.0)
        summary = ai_evaluation.get("summary", "")
        risks = ai_evaluation.get("risks", [])
        strengths = ai_evaluation.get("strengths", [])

        story.append(Paragraph("4. AI Investment Assessment & Risk Audit", section_heading))
        story.append(Spacer(1, 4))
        story.append(Paragraph(f"Verdict: <b>{verdict}</b> | Attractiveness Score: <b>{score}/100</b>", body_bold))
        story.append(Spacer(1, 4))
        story.append(Paragraph(f"<b>Executive Summary:</b> {summary}", body_style))
        story.append(Spacer(1, 6))

        if strengths:
            story.append(Paragraph("<b>Identified Financial Strengths:</b>", body_style))
            for s in strengths[:3]:
                story.append(Paragraph(f"• {s}", body_style))
            story.append(Spacer(1, 4))

        if risks:
            story.append(Paragraph("<b>Primary Investment Risk Factors:</b>", body_style))
            for r in risks[:3]:
                story.append(Paragraph(f"• {r}", body_style))
            story.append(Spacer(1, 6))

    # 7. Disclaimers & Signature
    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1"), spaceAfter=6, spaceBefore=4))
    disclaimer_text = (
        "CONFIDENTIAL & INFORMATIONAL ONLY: This investment report is compiled by EstateIQ. Estimates are calculated using "
        "the specific financial and loan assumptions entered by the user. Real-world market values, mortgage rates, tenant vacancy durations, "
        "and taxation policies may fluctuate. This report does not represent a guarantee of return, property valuation appraisal, or professional financial advice."
    )
    story.append(Paragraph(disclaimer_text, disclaimer_style))

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
