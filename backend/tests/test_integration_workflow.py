import pytest
from starlette.testclient import TestClient


def test_complete_end_to_end_user_journey(client: TestClient):
    """
    Validates the complete 14-step user workflow on the backend:
    1. Register
    2. Login & Token Receipt
    3. User Me Profile
    4. Property Creation
    5. Property List & Single Read
    6. Property Update
    7. On-the-fly Financial Calculation
    8. Database Analysis Saving
    9. AI Evaluation (Rule-based / Mocked LLM)
    10. AI Multi-Property Comparison
    11. Favorites Bookmarking
    12. Favorites Listing
    13. Report Data & PDF Generation
    14. Property Deletion & Cascade Cleanliness
    """
    # Step 1: Register
    reg_res = client.post(
        "/api/auth/register",
        json={"email": "journey_user@estateiq.io", "password": "SecurePassword123!"},
    )
    assert reg_res.status_code == 201

    # Step 2: Login
    login_res = client.post(
        "/api/auth/login",
        data={"username": "journey_user@estateiq.io", "password": "SecurePassword123!"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Step 3: View profile
    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "journey_user@estateiq.io"

    # Step 4: Add property 1
    prop1_res = client.post(
        "/api/properties/",
        json={
            "title": "Koramangala 3BHK",
            "city": "Bengaluru",
            "property_type": "Apartment",
            "price": 12000000.0,
            "area": 1650.0,
            "expected_rent": 48000.0,
        },
        headers=headers,
    )
    assert prop1_res.status_code == 201
    p1_id = prop1_res.json()["id"]

    # Add property 2
    prop2_res = client.post(
        "/api/properties/",
        json={
            "title": "Whitefield Luxury Villa",
            "city": "Bengaluru",
            "property_type": "Villa",
            "price": 24000000.0,
            "area": 3200.0,
            "expected_rent": 90000.0,
        },
        headers=headers,
    )
    assert prop2_res.status_code == 201
    p2_id = prop2_res.json()["id"]

    # Step 5: List properties
    list_res = client.get("/api/properties/", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 2

    # Step 6: Edit property 1
    edit_res = client.put(
        f"/api/properties/{p1_id}",
        json={"title": "Koramangala 3BHK Prime"},
        headers=headers,
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["title"] == "Koramangala 3BHK Prime"

    # Step 7: Calculate on-the-fly metrics
    calc_res = client.post(
        "/api/analyses/calculate",
        json={
            "purchase_price": 12000000.0,
            "down_payment": 2400000.0,
            "interest_rate": 8.5,
            "loan_tenure_years": 20,
            "monthly_rent": 48000.0,
            "vacancy_rate": 5.0,
            "maintenance_monthly": 3000.0,
            "property_tax_annual": 15000.0,
            "insurance_annual": 8000.0,
            "other_expenses_monthly": 1000.0,
        },
        headers=headers,
    )
    assert calc_res.status_code == 200
    calc_data = calc_res.json()
    assert "gross_rental_yield" in calc_data
    assert "cap_rate" in calc_data
    assert "monthly_cash_flow" in calc_data

    # Step 8: Save investment analysis
    save_res = client.post(
        "/api/analyses/",
        json={
            "property_id": p1_id,
            "purchase_price": 12000000.0,
            "down_payment": 2400000.0,
            "interest_rate": 8.5,
            "loan_tenure_years": 20,
            "monthly_rent": 48000.0,
            "vacancy_rate": 5.0,
            "maintenance_monthly": 3000.0,
            "property_tax_annual": 15000.0,
            "insurance_annual": 8000.0,
            "other_expenses_monthly": 1000.0,
            "annual_appreciation_rate": 5.0,
            "annual_rent_growth_rate": 3.0,
            "annual_expense_growth_rate": 3.0,
        },
        headers=headers,
    )
    assert save_res.status_code == 201
    analysis_id = save_res.json()["id"]

    # Step 9: AI Evaluation
    eval_res = client.post(
        "/api/ai/evaluate",
        json={"property_id": p1_id, "analysis_id": analysis_id},
        headers=headers,
    )
    assert eval_res.status_code == 201
    eval_data = eval_res.json()
    assert eval_data["verdict"] in [
        "Potentially Attractive",
        "Requires Further Investigation",
        "Financially Risky",
        "Not Attractive under current assumptions",
        "Strong Buy",
        "Moderate Buy",
        "Hold / Caution",
        "High Risk / Avoid",
    ]
    assert 0 <= eval_data["attractiveness_score"] <= 100

    # Step 10: Multi-Property Comparison
    comp_res = client.post(
        "/api/ai/compare",
        json={"property_ids": [p1_id, p2_id]},
        headers=headers,
    )
    assert comp_res.status_code == 201
    comp_data = comp_res.json()
    assert len(comp_data["property_rankings"]) == 2
    assert "comparison_summary" in comp_data

    # Step 11: Add to Favorites
    fav_res = client.post(
        "/api/favorites/",
        json={"property_id": p1_id, "notes": "Top candidate for high rental demand"},
        headers=headers,
    )
    assert fav_res.status_code == 201

    # Step 12: List Favorites & Verify
    fav_list = client.get("/api/favorites/", headers=headers)
    assert fav_list.status_code == 200
    fav_ids = [f["property_id"] for f in fav_list.json()]
    assert p1_id in fav_ids

    # Step 13: Report Data & PDF Download
    report_data_res = client.get(f"/api/reports/{p1_id}/data", headers=headers)
    assert report_data_res.status_code == 200
    assert "EstateIQ" in report_data_res.json()["report_title"]

    pdf_res = client.get(f"/api/reports/{p1_id}/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers.get("content-type") == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF")

    # Step 14: Delete Property 1 and verify cascade
    del_res = client.delete(f"/api/properties/{p1_id}", headers=headers)
    assert del_res.status_code == 204

    # Verification: Property 1 is gone
    assert client.get(f"/api/properties/{p1_id}", headers=headers).status_code == 404
    # Verification: Report 1 is gone
    assert client.get(f"/api/reports/{p1_id}/data", headers=headers).status_code == 404
    # Verification: Favorite 1 is gone (cascaded)
    fav_list_after = client.get("/api/favorites/", headers=headers)
    assert p1_id not in [f["property_id"] for f in fav_list_after.json()]
