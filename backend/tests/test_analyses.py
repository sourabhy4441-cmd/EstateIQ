import pytest
from fastapi.testclient import TestClient


def create_authenticated_user_and_property(client: TestClient, email: str = "investor@example.com"):
    # Register & Login
    client.post("/api/auth/register", json={"email": email, "password": "securepassword123"})
    login_resp = client.post(
        "/api/auth/login",
        data={"username": email, "password": "securepassword123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create Property
    prop_resp = client.post(
        "/api/properties/",
        json={
            "title": "Sunset View Apartment",
            "city": "Mumbai",
            "property_type": "Apartment",
            "price": 7500000.0,
            "area": 1100.0,
            "expected_rent": 35000.0,
        },
        headers=headers,
    )
    property_id = prop_resp.json()["id"]

    return headers, property_id


def test_calculate_on_the_fly_unauthenticated(client: TestClient):
    resp = client.post(
        "/api/analyses/calculate",
        json={"purchase_price": 5000000, "monthly_rent": 25000},
    )
    assert resp.status_code == 401


def test_calculate_on_the_fly_success(client: TestClient):
    headers, _ = create_authenticated_user_and_property(client, "calc_user@example.com")

    resp = client.post(
        "/api/analyses/calculate",
        json={
            "purchase_price": 6000000.0,
            "down_payment": 1200000.0,
            "interest_rate": 8.5,
            "loan_tenure_years": 20,
            "monthly_rent": 30000.0,
            "vacancy_rate": 5.0,
            "maintenance_monthly": 2500.0,
            "property_tax_annual": 12000.0,
            "insurance_annual": 6000.0,
            "other_expenses_monthly": 1000.0,
            "annual_appreciation_rate": 6.0,
            "annual_rent_growth_rate": 4.0,
            "annual_expense_growth_rate": 3.0,
        },
        headers=headers,
    )

    assert resp.status_code == 200
    data = resp.json()
    assert data["purchase_price"] == 6000000.0
    assert data["gross_rental_yield"] == 6.0  # (360k / 6M) * 100
    assert data["monthly_emi"] > 0
    assert data["net_operating_income"] > 0
    assert len(data["projections"]) == 4  # 1, 3, 5, 10 years


def test_create_and_list_analysis(client: TestClient):
    headers, property_id = create_authenticated_user_and_property(client, "owner_analyst@example.com")

    # Create analysis
    create_resp = client.post(
        "/api/analyses/",
        json={
            "property_id": property_id,
            "purchase_price": 7500000.0,
            "down_payment": 1500000.0,
            "interest_rate": 8.5,
            "loan_tenure_years": 20,
            "monthly_rent": 35000.0,
            "vacancy_rate": 5.0,
            "maintenance_monthly": 3000.0,
            "property_tax_annual": 15000.0,
            "insurance_annual": 8000.0,
            "other_expenses_monthly": 1500.0,
        },
        headers=headers,
    )

    assert create_resp.status_code == 201
    created_data = create_resp.json()
    analysis_id = created_data["id"]
    assert created_data["property_id"] == property_id
    assert created_data["monthly_emi"] > 0
    assert created_data["gross_rental_yield"] == 5.6
    assert len(created_data["projections"]) == 4

    # List analyses
    list_resp = client.get("/api/analyses/", headers=headers)
    assert list_resp.status_code == 200
    analyses = list_resp.json()
    assert len(analyses) == 1
    assert analyses[0]["id"] == analysis_id

    # List with property filter
    filter_resp = client.get(f"/api/analyses/?property_id={property_id}", headers=headers)
    assert filter_resp.status_code == 200
    assert len(filter_resp.json()) == 1


def test_get_and_update_analysis(client: TestClient):
    headers, property_id = create_authenticated_user_and_property(client, "updater@example.com")

    create_resp = client.post(
        "/api/analyses/",
        json={
            "property_id": property_id,
            "purchase_price": 5000000.0,
            "down_payment": 1000000.0,
            "interest_rate": 8.0,
            "loan_tenure_years": 15,
            "monthly_rent": 25000.0,
        },
        headers=headers,
    )
    analysis_id = create_resp.json()["id"]

    # Retrieve single
    get_resp = client.get(f"/api/analyses/{analysis_id}", headers=headers)
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == analysis_id

    # Update rent and purchase price
    update_resp = client.put(
        f"/api/analyses/{analysis_id}",
        json={"monthly_rent": 30000.0, "down_payment": 2000000.0},
        headers=headers,
    )
    assert update_resp.status_code == 200
    updated = update_resp.json()
    assert updated["monthly_rent"] == 30000.0
    assert updated["down_payment"] == 2000000.0
    # Gross rental yield should now be (360k / 5M) * 100 = 7.2%
    assert updated["gross_rental_yield"] == 7.2


def test_delete_analysis(client: TestClient):
    headers, property_id = create_authenticated_user_and_property(client, "deleter@example.com")

    create_resp = client.post(
        "/api/analyses/",
        json={
            "property_id": property_id,
            "purchase_price": 5000000.0,
            "down_payment": 1000000.0,
            "monthly_rent": 25000.0,
        },
        headers=headers,
    )
    analysis_id = create_resp.json()["id"]

    del_resp = client.delete(f"/api/analyses/{analysis_id}", headers=headers)
    assert del_resp.status_code == 204

    # Subsequent retrieval should 404
    get_resp = client.get(f"/api/analyses/{analysis_id}", headers=headers)
    assert get_resp.status_code == 404


def test_prevent_cross_user_analysis_access(client: TestClient):
    """Ensure User A cannot access, modify, or delete User B's analyses, nor attach to User B's property."""
    headers_a, prop_a = create_authenticated_user_and_property(client, "usera_ana@example.com")
    headers_b, prop_b = create_authenticated_user_and_property(client, "userb_ana@example.com")

    # User A creates analysis on Property A
    create_a = client.post(
        "/api/analyses/",
        json={
            "property_id": prop_a,
            "purchase_price": 5000000.0,
            "down_payment": 1000000.0,
            "monthly_rent": 25000.0,
        },
        headers=headers_a,
    )
    analysis_a_id = create_a.json()["id"]

    # User B attempts to access User A's analysis -> 404
    resp_b_get = client.get(f"/api/analyses/{analysis_a_id}", headers=headers_b)
    assert resp_b_get.status_code == 404

    # User B attempts to update User A's analysis -> 404
    resp_b_put = client.put(
        f"/api/analyses/{analysis_a_id}",
        json={"monthly_rent": 50000.0},
        headers=headers_b,
    )
    assert resp_b_put.status_code == 404

    # User B attempts to delete User A's analysis -> 404
    resp_b_del = client.delete(f"/api/analyses/{analysis_a_id}", headers=headers_b)
    assert resp_b_del.status_code == 404

    # User B attempts to create an analysis attached to User A's property -> 404
    resp_b_create_on_a = client.post(
        "/api/analyses/",
        json={
            "property_id": prop_a,
            "purchase_price": 5000000.0,
            "down_payment": 1000000.0,
            "monthly_rent": 25000.0,
        },
        headers=headers_b,
    )
    assert resp_b_create_on_a.status_code == 404
