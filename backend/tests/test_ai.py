import asyncio
from unittest.mock import patch, AsyncMock
import pytest
from fastapi.testclient import TestClient

from app.core.ai_service import ai_service, EvaluationResult


def create_user_and_properties(client: TestClient, prefix: str = "ai_user"):
    email = f"{prefix}@example.com"
    client.post("/api/auth/register", json={"email": email, "password": "securepassword123"})
    login_resp = client.post(
        "/api/auth/login",
        data={"username": email, "password": "securepassword123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    prop1_resp = client.post(
        "/api/properties/",
        json={
            "title": "Bandra Luxury Apartment",
            "city": "Mumbai",
            "property_type": "Apartment",
            "price": 8000000.0,
            "area": 1100.0,
            "expected_rent": 38000.0,
        },
        headers=headers,
    )
    prop1_id = prop1_resp.json()["id"]

    prop2_resp = client.post(
        "/api/properties/",
        json={
            "title": "Koregaon Park Villa",
            "city": "Pune",
            "property_type": "Villa",
            "price": 6000000.0,
            "area": 1800.0,
            "expected_rent": 32000.0,
        },
        headers=headers,
    )
    prop2_id = prop2_resp.json()["id"]

    return headers, prop1_id, prop2_id


def test_ai_status_endpoint(client: TestClient):
    headers, _, _ = create_user_and_properties(client, "status_user")
    resp = client.get("/api/ai/status", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "active_provider" in data
    assert "model" in data
    assert "gemini_configured" in data


def test_evaluate_property_unauthenticated(client: TestClient):
    resp = client.post("/api/ai/evaluate", json={"property_id": 1})
    assert resp.status_code == 401


def test_evaluate_property_success(client: TestClient):
    headers, prop1_id, _ = create_user_and_properties(client, "eval_user")

    resp = client.post(
        "/api/ai/evaluate",
        json={"property_id": prop1_id, "user_notes": "Close to metro station."},
        headers=headers,
    )

    assert resp.status_code == 201
    data = resp.json()
    assert data["property_id"] == prop1_id
    assert "verdict" in data
    assert 0 <= data["attractiveness_score"] <= 100
    assert len(data["strengths"]) > 0
    assert len(data["risks"]) > 0
    assert "financial_metrics" in data
    assert data["financial_metrics"]["purchase_price"] == 8000000.0

    eval_id = data["id"]

    # List evaluations
    list_resp = client.get("/api/ai/evaluations", headers=headers)
    assert list_resp.status_code == 200
    assert len(list_resp.json()) >= 1

    # Get single evaluation
    get_resp = client.get(f"/api/ai/evaluations/{eval_id}", headers=headers)
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == eval_id

    # Delete evaluation
    del_resp = client.delete(f"/api/ai/evaluations/{eval_id}", headers=headers)
    assert del_resp.status_code == 204


def test_prevent_cross_user_property_evaluation(client: TestClient):
    headers_a, prop_a, _ = create_user_and_properties(client, "usera_ai")
    headers_b, _, _ = create_user_and_properties(client, "userb_ai")

    # User B attempts to evaluate User A's property
    resp = client.post(
        "/api/ai/evaluate",
        json={"property_id": prop_a},
        headers=headers_b,
    )
    assert resp.status_code == 404


def test_compare_properties_success(client: TestClient):
    headers, prop1_id, prop2_id = create_user_and_properties(client, "comp_user")

    resp = client.post(
        "/api/ai/compare",
        json={"property_ids": [prop1_id, prop2_id]},
        headers=headers,
    )

    assert resp.status_code == 201
    data = resp.json()
    assert len(data["property_rankings"]) == 2
    assert data["winner_property_id"] in [prop1_id, prop2_id]
    assert len(data["key_takeaways"]) > 0

    # List comparisons
    list_resp = client.get("/api/ai/comparisons", headers=headers)
    assert list_resp.status_code == 200
    assert len(list_resp.json()) >= 1


def test_compare_cross_user_properties_denied(client: TestClient):
    headers_a, prop_a1, _ = create_user_and_properties(client, "usera_comp")
    headers_b, prop_b1, _ = create_user_and_properties(client, "userb_comp")

    # User B tries to mix their property with User A's property
    resp = client.post(
        "/api/ai/compare",
        json={"property_ids": [prop_b1, prop_a1]},
        headers=headers_b,
    )
    assert resp.status_code == 404


def test_ai_advisor_chat(client: TestClient):
    headers, prop1_id, _ = create_user_and_properties(client, "chat_user")

    # Ask without property context
    resp1 = client.post(
        "/api/ai/chat",
        json={"question": "What is rental yield and how is it calculated?"},
        headers=headers,
    )
    assert resp1.status_code == 200
    assert len(resp1.json()["answer"]) > 10

    # Ask with property context
    resp2 = client.post(
        "/api/ai/chat",
        json={"question": "What is the monthly cash flow and rental yield for this property?", "property_id": prop1_id},
        headers=headers,
    )
    assert resp2.status_code == 200
    answer = resp2.json()["answer"]
    assert "Bandra Luxury Apartment" in answer or "rental yield" in answer.lower()

    # Get history
    hist_resp = client.get("/api/ai/chat/history", headers=headers)
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()) >= 2


def test_ai_service_llm_mocking():
    """Verify that when external LLM is called, responses are validated against Pydantic schema."""
    async def _run():
        fake_metrics = {
            "purchase_price": 5000000.0,
            "monthly_rent": 25000.0,
            "gross_rental_yield": 6.0,
            "net_operating_income": 250000.0,
            "monthly_cash_flow": 5000.0,
        }
        fake_prop = {"id": 1, "title": "Mock Villa", "city": "Goa", "price": 5000000.0}

        mock_llm_result = EvaluationResult(
            verdict="Potentially Attractive",
            attractiveness_score=82.5,
            summary="Mock generative evaluation summary.",
            strengths=["High rental yield", "Positive cash flow"],
            weaknesses=["Requires upfront maintenance"],
            risks=["Tenant vacancy in off-season"],
            missing_information=["Local property tax assessment"],
            suggested_next_steps=["Schedule inspection"],
            provider="Mock Google Gemini (gemini-1.5-flash)",
        )

        with patch.object(ai_service, "_call_gemini_evaluation", new=AsyncMock(return_value=mock_llm_result)):
            with patch.object(ai_service, "gemini_api_key", "test-fake-key"):
                result = await ai_service.evaluate_property(fake_prop, fake_metrics)
                assert result.verdict == "Potentially Attractive"
                assert result.attractiveness_score == 82.5
                assert "High rental yield" in result.strengths
                assert result.provider == "Mock Google Gemini (gemini-1.5-flash)"

    asyncio.run(_run())
