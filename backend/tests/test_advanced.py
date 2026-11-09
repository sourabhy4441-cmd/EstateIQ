import pytest
from fastapi.testclient import TestClient


def create_user_with_property(client: TestClient, prefix: str = "adv_user"):
    email = f"{prefix}@example.com"
    client.post("/api/auth/register", json={"email": email, "password": "securepassword123"})
    login_resp = client.post(
        "/api/auth/login",
        data={"username": email, "password": "securepassword123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    prop_resp = client.post(
        "/api/properties/",
        json={
            "title": "Powai Lake View Penthouse",
            "city": "Mumbai",
            "property_type": "Apartment",
            "price": 12000000.0,
            "area": 1600.0,
            "expected_rent": 55000.0,
        },
        headers=headers,
    )
    prop_id = prop_resp.json()["id"]

    return headers, prop_id


def test_add_and_list_favorite(client: TestClient):
    headers, prop_id = create_user_with_property(client, "fav_user1")

    # Initially should not be favorite
    check1 = client.get(f"/api/favorites/check/{prop_id}", headers=headers)
    assert check1.status_code == 200
    assert check1.json()["is_favorite"] is False

    # Add to favorites
    add_resp = client.post(
        "/api/favorites/",
        json={"property_id": prop_id, "notes": "High rental demand near IT park."},
        headers=headers,
    )
    assert add_resp.status_code == 201
    fav_data = add_resp.json()
    assert fav_data["property_id"] == prop_id
    assert fav_data["notes"] == "High rental demand near IT park."

    # Check favorite is now true
    check2 = client.get(f"/api/favorites/check/{prop_id}", headers=headers)
    assert check2.status_code == 200
    assert check2.json()["is_favorite"] is True

    # List favorites
    list_resp = client.get("/api/favorites/", headers=headers)
    assert list_resp.status_code == 200
    favs = list_resp.json()
    assert len(favs) == 1
    assert favs[0]["property"]["title"] == "Powai Lake View Penthouse"


def test_prevent_duplicate_favorite(client: TestClient):
    headers, prop_id = create_user_with_property(client, "fav_user_dup")

    # Add once
    res1 = client.post("/api/favorites/", json={"property_id": prop_id}, headers=headers)
    assert res1.status_code == 201

    # Add second time -> 400 Bad Request
    res2 = client.post("/api/favorites/", json={"property_id": prop_id}, headers=headers)
    assert res2.status_code == 400


def test_remove_favorite(client: TestClient):
    headers, prop_id = create_user_with_property(client, "fav_user_del")

    client.post("/api/favorites/", json={"property_id": prop_id}, headers=headers)

    # Delete
    del_resp = client.delete(f"/api/favorites/{prop_id}", headers=headers)
    assert del_resp.status_code == 204

    # Verify check is false
    check = client.get(f"/api/favorites/check/{prop_id}", headers=headers)
    assert check.json()["is_favorite"] is False


def test_prevent_cross_user_favorite(client: TestClient):
    headers_a, prop_a = create_user_with_property(client, "user_a_fav")
    headers_b, _ = create_user_with_property(client, "user_b_fav")

    # User B tries to favorite User A's private property
    resp = client.post("/api/favorites/", json={"property_id": prop_a}, headers=headers_b)
    assert resp.status_code == 404


def test_pdf_report_generation(client: TestClient):
    headers, prop_id = create_user_with_property(client, "pdf_user")

    # Create an analysis for the property
    client.post(
        "/api/analyses/",
        json={
            "property_id": prop_id,
            "purchase_price": 12000000.0,
            "down_payment": 2400000.0,
            "interest_rate": 8.5,
            "loan_tenure_years": 20,
            "monthly_rent": 55000.0,
        },
        headers=headers,
    )

    # Request PDF download
    pdf_resp = client.get(f"/api/reports/{prop_id}/pdf", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert "attachment; filename=" in pdf_resp.headers["content-disposition"]
    # PDF magic bytes
    assert pdf_resp.content.startswith(b"%PDF")
    assert len(pdf_resp.content) > 1000


def test_report_data_endpoint(client: TestClient):
    headers, prop_id = create_user_with_property(client, "rep_data_user")

    resp = client.get(f"/api/reports/{prop_id}/data", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "property" in data
    assert "metrics" in data
    assert "projections" in data
    assert len(data["projections"]) == 4
    assert data["property"]["title"] == "Powai Lake View Penthouse"


def test_prevent_cross_user_report_access(client: TestClient):
    headers_a, prop_a = create_user_with_property(client, "user_a_rep")
    headers_b, _ = create_user_with_property(client, "user_b_rep")

    # User B tries to download User A's report -> 404
    pdf_resp = client.get(f"/api/reports/{prop_a}/pdf", headers=headers_b)
    assert pdf_resp.status_code == 404

    data_resp = client.get(f"/api/reports/{prop_a}/data", headers=headers_b)
    assert data_resp.status_code == 404
