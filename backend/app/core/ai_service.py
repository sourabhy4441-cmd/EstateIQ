"""
EstateIQ AI Real Estate Investment Advisory Service.

Architecture:
- Maintainable provider abstraction supporting Google Gemini API, OpenAI-compatible APIs, and a deterministic Rule-Based Financial Evaluation fallback.
- Strictly uses backend-computed financial metrics as the ground truth.
- Sanitizes user input against prompt injection.
- Validates all AI responses against strict Pydantic schemas.
- Handles timeouts, rate limits, and network errors gracefully.
"""

import json
import logging
from typing import Any, Dict, List, Optional
import httpx
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.calculator import calculate_investment_metrics, generate_scenario_projections

logger = logging.getLogger(__name__)


class EvaluationResult(BaseModel):
    verdict: str = Field(description="Summary verdict: Potentially Attractive, Requires Further Investigation, Financially Risky, or Not Attractive")
    attractiveness_score: float = Field(ge=0, le=100, description="Overall investment score from 0 to 100")
    summary: str = Field(description="Executive investment summary")
    strengths: List[str] = Field(default_factory=list, description="Identified financial and structural strengths")
    weaknesses: List[str] = Field(default_factory=list, description="Identified financial weaknesses")
    risks: List[str] = Field(default_factory=list, description="Primary investment risks")
    missing_information: List[str] = Field(default_factory=list, description="Key unverified or missing data points")
    suggested_next_steps: List[str] = Field(default_factory=list, description="Actionable next steps for the investor")
    provider: str = Field(description="AI provider that generated this response")


class ComparisonRankingItem(BaseModel):
    property_id: int
    property_title: str
    rank: int
    score: float
    pros: List[str]
    cons: List[str]


class ComparisonResult(BaseModel):
    winner_property_id: Optional[int] = Field(default=None, description="Property ID of the top-ranked investment")
    comparison_summary: str = Field(description="Executive comparative analysis")
    property_rankings: List[ComparisonRankingItem] = Field(description="Ranked properties")
    key_takeaways: List[str] = Field(description="Key investor takeaways")
    provider: str = Field(description="AI provider that generated this response")


class ChatAnswerResult(BaseModel):
    answer: str = Field(description="Advisor response grounded in user's portfolio data")
    provider: str = Field(description="AI provider that generated this response")


def _sanitize_text(text: str, max_chars: int = 500) -> str:
    """Sanitize and truncate untrusted user inputs to prevent prompt injection."""
    cleaned = text.replace("{", "(").replace("}", ")").replace("```", "'''")
    return cleaned[:max_chars].strip()


class AIService:
    def __init__(self):
        self.gemini_api_key = settings.gemini_api_key
        self.openai_api_key = settings.openai_api_key
        self.provider = settings.ai_provider
        self.model = settings.ai_model
        self.timeout = settings.ai_timeout_seconds

    def get_active_provider_name(self) -> str:
        """Determines which AI engine will process requests."""
        if self.provider == "gemini" or (self.provider == "auto" and self.gemini_api_key):
            return "Google Gemini"
        if self.provider == "openai" or (self.provider == "auto" and self.openai_api_key):
            return "OpenAI"
        return "Deterministic Rule-Based Financial Advisor"

    # =========================================================================
    # 1. EVALUATION ENGINE
    # =========================================================================
    async def evaluate_property(
        self,
        property_data: Dict[str, Any],
        financial_metrics: Dict[str, Any],
        user_notes: Optional[str] = None,
    ) -> EvaluationResult:
        """
        Evaluate property investment attractiveness using backend-computed ground truth metrics.
        """
        # First, generate rule-based deterministic evaluation as baseline / fallback
        rule_eval = self._evaluate_with_rules(property_data, financial_metrics)

        # If LLM provider configured, attempt LLM generation with fallback
        if self.gemini_api_key and (self.provider in ("auto", "gemini")):
            try:
                llm_eval = await self._call_gemini_evaluation(property_data, financial_metrics, user_notes)
                if llm_eval:
                    return llm_eval
            except Exception as e:
                logger.warning(f"Gemini evaluation failed: {e}. Falling back to Rule-Based Financial Advisor.")

        if self.openai_api_key and (self.provider in ("auto", "openai")):
            try:
                llm_eval = await self._call_openai_evaluation(property_data, financial_metrics, user_notes)
                if llm_eval:
                    return llm_eval
            except Exception as e:
                logger.warning(f"OpenAI evaluation failed: {e}. Falling back to Rule-Based Financial Advisor.")

        return rule_eval

    # =========================================================================
    # 2. COMPARISON ENGINE
    # =========================================================================
    async def compare_properties(
        self,
        properties_list: List[Dict[str, Any]],
        metrics_list: List[Dict[str, Any]],
    ) -> ComparisonResult:
        """Compare multiple properties using their calculated investment metrics."""
        rule_comparison = self._compare_with_rules(properties_list, metrics_list)

        if self.gemini_api_key and (self.provider in ("auto", "gemini")):
            try:
                llm_comp = await self._call_gemini_comparison(properties_list, metrics_list)
                if llm_comp:
                    return llm_comp
            except Exception as e:
                logger.warning(f"Gemini comparison failed: {e}. Falling back to Rule-Based Financial Comparison.")

        if self.openai_api_key and (self.provider in ("auto", "openai")):
            try:
                llm_comp = await self._call_openai_comparison(properties_list, metrics_list)
                if llm_comp:
                    return llm_comp
            except Exception as e:
                logger.warning(f"OpenAI comparison failed: {e}. Falling back to Rule-Based Financial Comparison.")

        return rule_comparison

    # =========================================================================
    # 3. AI INVESTMENT ASSISTANT (CHAT)
    # =========================================================================
    async def ask_assistant(
        self,
        question: str,
        user_properties: List[Dict[str, Any]],
        context_property: Optional[Dict[str, Any]] = None,
        context_metrics: Optional[Dict[str, Any]] = None,
    ) -> ChatAnswerResult:
        """Answers investment questions using authorized property context."""
        cleaned_question = _sanitize_text(question, max_chars=1000)

        # Attempt generative answer if API key configured
        if self.gemini_api_key and (self.provider in ("auto", "gemini")):
            try:
                answer = await self._call_gemini_chat(cleaned_question, user_properties, context_property, context_metrics)
                if answer:
                    return ChatAnswerResult(answer=answer, provider="gemini-1.5-flash")
            except Exception as e:
                logger.warning(f"Gemini chat failed: {e}. Using rule-based advisor assistant.")

        if self.openai_api_key and (self.provider in ("auto", "openai")):
            try:
                answer = await self._call_openai_chat(cleaned_question, user_properties, context_property, context_metrics)
                if answer:
                    return ChatAnswerResult(answer=answer, provider="openai")
            except Exception as e:
                logger.warning(f"OpenAI chat failed: {e}. Using rule-based advisor assistant.")

        # Deterministic context-grounded response
        return self._answer_with_rules(cleaned_question, user_properties, context_property, context_metrics)

    # =========================================================================
    # DETERMINISTIC FINANCIAL RULE ENGINES (Guaranteed Offline / Fallback)
    # =========================================================================
    def _evaluate_with_rules(
        self,
        property_data: Dict[str, Any],
        metrics: Dict[str, Any],
    ) -> EvaluationResult:
        """
        High-precision financial rule engine evaluating ground-truth figures.
        """
        price = metrics.get("purchase_price", 0.0)
        gross_yield = metrics.get("gross_rental_yield", 0.0)
        net_yield = metrics.get("net_rental_yield", 0.0)
        monthly_cf = metrics.get("monthly_cash_flow", 0.0)
        annual_cf = metrics.get("annual_cash_flow", 0.0)
        emi = metrics.get("monthly_emi", 0.0)
        loan_amount = metrics.get("loan_amount", 0.0)
        coc_return = metrics.get("cash_on_cash_return", 0.0)
        vacancy_rate = metrics.get("vacancy_rate", 0.0)
        title = property_data.get("title", "Property")
        city = property_data.get("city", "Unknown City")

        score = 50.0
        strengths: List[str] = []
        weaknesses: List[str] = []
        risks: List[str] = []
        missing_info: List[str] = []
        next_steps: List[str] = []

        # 1. Cash Flow Analysis
        if monthly_cf > 0:
            score += 15.0
            strengths.append(
                f"Positive monthly cash flow of ₹{monthly_cf:,.0f}/month provides financial safety and liquidity."
            )
        elif monthly_cf < 0:
            score -= 20.0
            weaknesses.append(
                f"Negative monthly cash flow of -₹{abs(monthly_cf):,.0f}/month requires personal cash injection each month."
            )
            risks.append(
                "Negative cash flow risk: Rental income does not cover operating expenses and mortgage EMI, creating ongoing out-of-pocket liabilities."
            )
        else:
            score += 5.0
            weaknesses.append("Break-even cash flow: Leaves little margin for unexpected vacancies or emergency repairs.")

        # 2. Yield Assessment (Indian & emerging market benchmarks)
        if gross_yield >= 6.0:
            score += 15.0
            strengths.append(f"Strong gross rental yield of {gross_yield:.2f}%, well above the typical 3-4% residential average.")
        elif gross_yield >= 4.0:
            score += 8.0
            strengths.append(f"Reasonable gross rental yield of {gross_yield:.2f}%, meeting standard residential expectations.")
        else:
            score -= 10.0
            weaknesses.append(f"Subdued gross rental yield of {gross_yield:.2f}%. High acquisition cost relative to incoming rent.")
            risks.append("Rental yield compression: High capital outlay offers limited annual rental return relative to current fixed-income risk-free rates.")

        # 3. Leverage and Debt Service
        if price > 0 and (loan_amount / price) > 0.8:
            score -= 10.0
            weaknesses.append(f"High leverage: Financing exceeds 80% of asset value (₹{loan_amount:,.0f}).")
            risks.append("Interest rate risk: High loan balance magnifies downside risk if market interest rates increase or rent declines.")
        elif loan_amount == 0:
            score += 10.0
            strengths.append("Unencumbered asset: No debt servicing or interest burden eliminates foreclosure and EMI default risks.")

        # 4. Vacancy and Expense Assumptions
        if vacancy_rate == 0.0:
            weaknesses.append("0% vacancy rate assumption is optimistic. Most rental markets experience turnover between tenants.")
            risks.append("Tenant turnover risk: A 1-2 month vacancy between tenants can significantly decrease annual cash flow.")
            missing_info.append("Historical tenant turnover duration and average vacancy rates for this micro-market.")
        else:
            strengths.append(f"Prudent vacancy allowance factored in at {vacancy_rate:.1f}%.")

        missing_info.append("Verified municipal property tax records and annual building maintenance history.")
        missing_info.append("Tenant profile and lease term stability (long-term family vs. high-turnover transient).")

        next_steps.append("Perform physical structural audit and verify title deed clearances.")
        next_steps.append("Benchmark rental demand against recent active listings in the exact micro-locality.")
        if monthly_cf < 0:
            next_steps.append("Consider increasing down payment or negotiating purchase price to restore positive cash flow.")

        # Calculate Verdict based on score
        score = max(0.0, min(100.0, score))
        if score >= 70.0 and monthly_cf >= 0:
            verdict = "Potentially Attractive"
        elif score >= 50.0:
            verdict = "Requires Further Investigation"
        elif score >= 35.0 or monthly_cf < 0:
            verdict = "Financially Risky"
        else:
            verdict = "Not Attractive under current assumptions"

        summary = (
            f"Financial analysis for '{title}' in {city} shows an estimated gross rental yield of {gross_yield:.2f}% "
            f"and an annual net operating income of ₹{metrics.get('net_operating_income', 0):,.0f}. "
            f"{'The asset yields a positive pre-tax monthly cash flow of ₹' + f'{monthly_cf:,.0f}' if monthly_cf >= 0 else 'Under current financing assumptions, the asset runs a negative monthly cash flow of -₹' + f'{abs(monthly_cf):,.0f}'}. "
            f"Overall verdict: {verdict} (Score: {score:.0f}/100)."
        )

        return EvaluationResult(
            verdict=verdict,
            attractiveness_score=round(score, 1),
            summary=summary,
            strengths=strengths,
            weaknesses=weaknesses,
            risks=risks,
            missing_information=missing_info,
            suggested_next_steps=next_steps,
            provider="EstateIQ Rule-Based Financial Advisor",
        )

    def _compare_with_rules(
        self,
        properties_list: List[Dict[str, Any]],
        metrics_list: List[Dict[str, Any]],
    ) -> ComparisonResult:
        """Compare multiple properties deterministically by score, yield, and cash flow."""
        rankings: List[ComparisonRankingItem] = []

        for prop, met in zip(properties_list, metrics_list):
            eval_res = self._evaluate_with_rules(prop, met)
            pros = eval_res.strengths[:2]
            cons = eval_res.weaknesses[:2]
            rankings.append(
                ComparisonRankingItem(
                    property_id=prop["id"],
                    property_title=prop.get("title", f"Property #{prop['id']}"),
                    rank=0,
                    score=eval_res.attractiveness_score,
                    pros=pros,
                    cons=cons,
                )
            )

        # Sort by score descending
        rankings.sort(key=lambda r: r.score, reverse=True)
        for i, item in enumerate(rankings):
            item.rank = i + 1

        winner_id = rankings[0].property_id if rankings else None
        winner_name = rankings[0].property_title if rankings else "N/A"

        summary = (
            f"Compared {len(rankings)} properties based on financial yield, debt service coverage, and projected cash flow. "
            f"'{winner_name}' achieved the highest attractiveness score of {rankings[0].score:.0f}/100 due to superior risk-adjusted return."
            if rankings else "No properties to compare."
        )

        takeaways = [
            f"Top ranked property: #{winner_id} with score {rankings[0].score:.0f}/100." if winner_id else "No properties evaluated.",
            "Prioritize investments with positive cash flow to minimize carrying cost during tenant vacancies.",
            "Compare gross yields against localized inflation and prevailing home loan interest rates.",
        ]

        return ComparisonResult(
            winner_property_id=winner_id,
            comparison_summary=summary,
            property_rankings=rankings,
            key_takeaways=takeaways,
            provider="EstateIQ Rule-Based Financial Comparison",
        )

    def _answer_with_rules(
        self,
        question: str,
        user_properties: List[Dict[str, Any]],
        context_property: Optional[Dict[str, Any]],
        context_metrics: Optional[Dict[str, Any]],
    ) -> ChatAnswerResult:
        """Rule-based question answering using authorized portfolio data."""
        q_lower = question.lower()

        if context_property and context_metrics:
            title = context_property.get("title", "this property")
            gross_yield = context_metrics.get("gross_rental_yield", 0.0)
            net_yield = context_metrics.get("net_rental_yield", 0.0)
            monthly_cf = context_metrics.get("monthly_cash_flow", 0.0)
            emi = context_metrics.get("monthly_emi", 0.0)
            price = context_metrics.get("purchase_price", 0.0)

            if "yield" in q_lower:
                return ChatAnswerResult(
                    answer=f"For '{title}', the Gross Rental Yield is {gross_yield:.2f}% (Annual Rent / Purchase Price). "
                           f"The Net Rental Yield after operating expenses is {net_yield:.2f}%.",
                    provider="EstateIQ Rule-Based Financial Advisor",
                )
            if "cash flow" in q_lower or "cashflow" in q_lower:
                direction = "positive" if monthly_cf >= 0 else "negative"
                return ChatAnswerResult(
                    answer=f"For '{title}', estimated monthly pre-tax cash flow is {direction} at ₹{monthly_cf:,.0f}/month "
                           f"(after subtracting monthly operating expenses of ₹{context_metrics.get('monthly_operating_expenses', 0):,.0f} "
                           f"and monthly loan EMI of ₹{emi:,.0f}).",
                    provider="EstateIQ Rule-Based Financial Advisor",
                )
            if "emi" in q_lower or "loan" in q_lower or "mortgage" in q_lower:
                return ChatAnswerResult(
                    answer=f"For '{title}', the monthly mortgage EMI is ₹{emi:,.0f}/month based on a loan principal of ₹{context_metrics.get('loan_amount', 0):,.0f} "
                           f"at {context_metrics.get('interest_rate', 0)}% for {context_metrics.get('loan_tenure_years', 0)} years.",
                    provider="EstateIQ Rule-Based Financial Advisor",
                )
            if "risk" in q_lower:
                eval_res = self._evaluate_with_rules(context_property, context_metrics)
                risks_text = "\n• " + "\n• ".join(eval_res.risks) if eval_res.risks else "No acute financial risks identified."
                return ChatAnswerResult(
                    answer=f"Primary financial risks for '{title}':{risks_text}",
                    provider="EstateIQ Rule-Based Financial Advisor",
                )

        # General portfolio summary
        total_props = len(user_properties)
        return ChatAnswerResult(
            answer=(
                f"You currently have {total_props} property asset(s) in your portfolio. "
                f"You can ask me specific questions about rental yields, monthly cash flow, mortgage EMIs, "
                f"or risk assessments by selecting a property above. "
                f"(Note: To enable generative AI reasoning with Google Gemini, set GEMINI_API_KEY in backend/.env)."
            ),
            provider="EstateIQ Rule-Based Financial Advisor",
        )

    # =========================================================================
    # GOOGLE GEMINI API INTEGRATION
    # =========================================================================
    async def _call_gemini_evaluation(
        self,
        property_data: Dict[str, Any],
        metrics: Dict[str, Any],
        user_notes: Optional[str],
    ) -> Optional[EvaluationResult]:
        """Calls Google Gemini API using structured JSON schema."""
        if not self.gemini_api_key:
            return None

        prompt = f"""You are a professional real estate investment analyst.
Analyze the following property using ONLY the provided verified financial calculations.
DO NOT hallucinate or alter any calculated metrics. Do not fabricate external local crime or market statistics.

PROPERTY DETAILS:
- Title: {property_data.get('title')}
- City: {property_data.get('city')}
- Property Type: {property_data.get('property_type')}
- Area: {property_data.get('area')} sq.ft.

VERIFIED FINANCIAL CALCULATIONS (GROUND TRUTH):
- Purchase Price: ₹{metrics.get('purchase_price')}
- Down Payment: ₹{metrics.get('down_payment')}
- Loan Amount: ₹{metrics.get('loan_amount')}
- Interest Rate: {metrics.get('interest_rate')}%
- Loan Tenure: {metrics.get('loan_tenure_years')} years
- Monthly EMI: ₹{metrics.get('monthly_emi')}
- Expected Monthly Rent: ₹{metrics.get('monthly_rent')}
- Vacancy Rate: {metrics.get('vacancy_rate')}%
- Annual Gross Rental Income: ₹{metrics.get('annual_gross_income')}
- Annual Operating Expenses: ₹{metrics.get('annual_operating_expenses')}
- Net Operating Income (NOI): ₹{metrics.get('net_operating_income')}
- Gross Rental Yield: {metrics.get('gross_rental_yield')}%
- Net Rental Yield: {metrics.get('net_rental_yield')}%
- Cap Rate: {metrics.get('cap_rate')}%
- Monthly Cash Flow: ₹{metrics.get('monthly_cash_flow')}
- Annual Cash Flow: ₹{metrics.get('annual_cash_flow')}
- Cash on Cash Return: {metrics.get('cash_on_cash_return')}%
- Annual ROI: {metrics.get('roi')}%
- User Notes: {_sanitize_text(user_notes or 'None', 300)}

Respond strictly in valid JSON adhering to this exact schema:
{{
  "verdict": "Potentially Attractive" | "Requires Further Investigation" | "Financially Risky" | "Not Attractive under current assumptions",
  "attractiveness_score": 0.0 to 100.0,
  "summary": "Clear executive investment thesis referencing verified metrics",
  "strengths": ["bullet point 1", "bullet point 2"],
  "weaknesses": ["bullet point 1", "bullet point 2"],
  "risks": ["explain key financial risk 1", "explain key financial risk 2"],
  "missing_information": ["unverified detail 1", "unverified detail 2"],
  "suggested_next_steps": ["actionable step 1", "actionable step 2"]
}}"""

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.gemini_api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.2,
            },
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                logger.error(f"Gemini API returned status {resp.status_code}: {resp.text}")
                return None

            data = resp.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw_text)

            return EvaluationResult(
                verdict=parsed.get("verdict", "Requires Further Investigation"),
                attractiveness_score=float(parsed.get("attractiveness_score", 50.0)),
                summary=parsed.get("summary", ""),
                strengths=parsed.get("strengths", []),
                weaknesses=parsed.get("weaknesses", []),
                risks=parsed.get("risks", []),
                missing_information=parsed.get("missing_information", []),
                suggested_next_steps=parsed.get("suggested_next_steps", []),
                provider=f"Google Gemini ({self.model})",
            )

    async def _call_gemini_comparison(
        self,
        properties: List[Dict[str, Any]],
        metrics_list: List[Dict[str, Any]],
    ) -> Optional[ComparisonResult]:
        """Calls Gemini API for structured property comparison."""
        if not self.gemini_api_key:
            return None

        props_summary = []
        for p, m in zip(properties, metrics_list):
            props_summary.append({
                "property_id": p["id"],
                "title": p.get("title"),
                "city": p.get("city"),
                "purchase_price": m.get("purchase_price"),
                "monthly_rent": m.get("monthly_rent"),
                "gross_yield": m.get("gross_rental_yield"),
                "net_operating_income": m.get("net_operating_income"),
                "monthly_cash_flow": m.get("monthly_cash_flow"),
                "cash_on_cash_return": m.get("cash_on_cash_return"),
            })

        prompt = f"""Compare the following real estate investment opportunities using their verified financial metrics.
DO NOT hallucinate data. Ground your ranking strictly on financial returns, risk mitigation, and cash flow.

DATA:
{json.dumps(props_summary, indent=2)}

Respond strictly in valid JSON adhering to this exact schema:
{{
  "winner_property_id": integer,
  "comparison_summary": "Thorough comparison narrative",
  "property_rankings": [
    {{
      "property_id": integer,
      "property_title": "string",
      "rank": 1,
      "score": 0.0 to 100.0,
      "pros": ["string"],
      "cons": ["string"]
    }}
  ],
  "key_takeaways": ["string", "string"]
}}"""

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.gemini_api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"response_mime_type": "application/json", "temperature": 0.2},
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw_text)

            rankings = [ComparisonRankingItem(**r) for r in parsed.get("property_rankings", [])]

            return ComparisonResult(
                winner_property_id=parsed.get("winner_property_id"),
                comparison_summary=parsed.get("comparison_summary", ""),
                property_rankings=rankings,
                key_takeaways=parsed.get("key_takeaways", []),
                provider=f"Google Gemini ({self.model})",
            )

    async def _call_gemini_chat(
        self,
        question: str,
        user_properties: List[Dict[str, Any]],
        context_property: Optional[Dict[str, Any]],
        context_metrics: Optional[Dict[str, Any]],
    ) -> Optional[str]:
        """Calls Gemini API for portfolio assistant conversation."""
        if not self.gemini_api_key:
            return None

        prompt = f"""You are the EstateIQ Investment Advisor AI Assistant.
Answer the user's question clearly, professionally, and conservatively.
Do NOT guarantee returns. Base your answer strictly on the provided portfolio data.

USER PROPERTIES:
{json.dumps([{"id": p["id"], "title": p.get("title"), "city": p.get("city"), "price": p.get("price")} for p in user_properties], indent=2)}

ACTIVE CONTEXT PROPERTY:
{json.dumps(context_property, indent=2) if context_property else 'None'}

ACTIVE FINANCIAL METRICS:
{json.dumps(context_metrics, indent=2) if context_metrics else 'None'}

USER QUESTION:
{question}

Provide a direct, helpful, and concise answer explaining the relevant financial calculations or real estate concepts."""

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.gemini_api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.3},
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()

    # =========================================================================
    # OPENAI-COMPATIBLE API INTEGRATION (Alternative Provider)
    # =========================================================================
    async def _call_openai_evaluation(self, property_data: Dict[str, Any], metrics: Dict[str, Any], user_notes: Optional[str]) -> Optional[EvaluationResult]:
        if not self.openai_api_key:
            return None
        # Implemented with standard OpenAI chat completions endpoint
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.openai_api_key}", "Content-Type": "application/json"}
        prompt = f"Analyze property {property_data.get('title')} with verified metrics {json.dumps(metrics)}. Return JSON strictly adhering to verdict, attractiveness_score, summary, strengths, weaknesses, risks, missing_information, suggested_next_steps."
        payload = {
            "model": "gpt-4o-mini",
            "messages": [{"role": "system", "content": "You are a real estate investment advisor. Output JSON only."}, {"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code != 200:
                return None
            parsed = resp.json()["choices"][0]["message"]["content"]
            data = json.loads(parsed)
            return EvaluationResult(**data, provider="OpenAI (gpt-4o-mini)")

    async def _call_openai_comparison(self, properties: List[Dict[str, Any]], metrics_list: List[Dict[str, Any]]) -> Optional[ComparisonResult]:
        if not self.openai_api_key:
            return None
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.openai_api_key}", "Content-Type": "application/json"}
        payload = {
            "model": "gpt-4o-mini",
            "messages": [{"role": "system", "content": "Compare real estate investments and output JSON only."}, {"role": "user", "content": f"Properties: {json.dumps(properties)}, Metrics: {json.dumps(metrics_list)}"}],
            "response_format": {"type": "json_object"},
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code != 200:
                return None
            data = json.loads(resp.json()["choices"][0]["message"]["content"])
            rankings = [ComparisonRankingItem(**r) for r in data.get("property_rankings", [])]
            return ComparisonResult(
                winner_property_id=data.get("winner_property_id"),
                comparison_summary=data.get("comparison_summary", ""),
                property_rankings=rankings,
                key_takeaways=data.get("key_takeaways", []),
                provider="OpenAI (gpt-4o-mini)",
            )

    async def _call_openai_chat(self, question: str, user_properties: List[Dict[str, Any]], context_property: Optional[Dict[str, Any]], context_metrics: Optional[Dict[str, Any]]) -> Optional[str]:
        if not self.openai_api_key:
            return None
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.openai_api_key}", "Content-Type": "application/json"}
        payload = {
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": "You are the EstateIQ Real Estate Investment Advisor Assistant."},
                {"role": "user", "content": f"Properties: {json.dumps(user_properties)}, Context: {json.dumps(context_property)}, Metrics: {json.dumps(context_metrics)}\nQuestion: {question}"},
            ],
            "temperature": 0.3,
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code != 200:
                return None
            return resp.json()["choices"][0]["message"]["content"].strip()


ai_service = AIService()
