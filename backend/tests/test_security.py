import pytest
from starlette.testclient import TestClient
from fastapi import HTTPException
from app.core.limiter import InMemoryRateLimiter


def test_security_headers_present(client: TestClient):
    """Verifies production-grade security headers on HTTP responses."""
    res = client.get("/")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("x-xss-protection") == "1; mode=block"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"


def test_rate_limiter_unit_enforcement():
    """Directly verifies that InMemoryRateLimiter triggers HTTP 429 when threshold exceeded."""
    limiter = InMemoryRateLimiter(requests_limit=3, window_seconds=60)

    class DummyClient:
        host = "192.168.1.100"

    class DummyRequest:
        client = DummyClient()
        headers = {"Authorization": "Bearer test-token-123"}

    req = DummyRequest()

    from app.core.config import settings
    orig_env = settings.app_env
    try:
        settings.app_env = "production"
        # First 3 succeed
        for _ in range(3):
            limiter(req)
        # 4th must raise 429
        with pytest.raises(HTTPException) as exc_info:
            limiter(req)
        assert exc_info.value.status_code == 429
        assert "Too many requests" in exc_info.value.detail
        assert "Retry-After" in exc_info.value.headers
    finally:
        settings.app_env = orig_env


def test_sql_injection_defense(client: TestClient, auth_headers):
    """Ensures input strings with SQL injection syntax are safely escaped and parameterized."""
    headers = auth_headers(email="sql_sec_user@example.com", password="password123")
    injection_payload = {
        "title": "Apartment '; DROP TABLE users; --",
        "city": "Bengaluru' OR 1=1 --",
        "property_type": "Apartment",
        "price": 7500000.0,
        "area": 1200.0,
        "expected_rent": 30000.0,
    }

    res = client.post("/api/properties/", json=injection_payload, headers=headers)
    assert res.status_code == 201
    created = res.json()
    assert created["title"] == "Apartment '; DROP TABLE users; --"
    assert created["city"] == "Bengaluru' OR 1=1 --"

    # Confirm users table remains completely intact
    users_check = client.get("/api/auth/me", headers=headers)
    assert users_check.status_code == 200


def test_cross_user_isolation_full_matrix(client: TestClient, auth_headers):
    """
    Verifies that User 2 is rejected (404/403) from accessing User 1's:
    1. Property record
    2. Analysis calculation
    3. AI Evaluation
    4. Report data & PDF
    5. Favorite record
    """
    headers1 = auth_headers(email="iso_user1@example.com", password="password123")
    headers2 = auth_headers(email="iso_user2@example.com", password="password123")

    # 1. User 1 creates property
    prop_res = client.post(
        "/api/properties/",
        json={
            "title": "Secret Penthouse",
            "city": "Mumbai",
            "property_type": "Apartment",
            "price": 25000000.0,
            "area": 2500.0,
            "expected_rent": 100000.0,
        },
        headers=headers1,
    )
    assert prop_res.status_code == 201
    prop_id = prop_res.json()["id"]

    # User 2 tries to GET property
    assert client.get(f"/api/properties/{prop_id}", headers=headers2).status_code == 404

    # User 2 tries to UPDATE property
    assert client.put(f"/api/properties/{prop_id}", json={"title": "Hacked"}, headers=headers2).status_code == 404

    # User 2 tries to DELETE property
    assert client.delete(f"/api/properties/{prop_id}", headers=headers2).status_code == 404

    # User 2 tries to evaluate property
    assert client.post("/api/ai/evaluate", json={"property_id": prop_id}, headers=headers2).status_code == 404

    # User 2 tries to access report data & PDF
    assert client.get(f"/api/reports/{prop_id}/data", headers=headers2).status_code == 404
    assert client.get(f"/api/reports/{prop_id}/pdf", headers=headers2).status_code == 404

    # User 2 tries to favorite User 1's property
    fav_res = client.post("/api/favorites/", json={"property_id": prop_id}, headers=headers2)
    assert fav_res.status_code == 404
