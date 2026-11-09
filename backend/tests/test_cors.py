def test_cors_preflight_localhost(client):
    headers = {
        "Origin": "http://localhost:3000",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Authorization,Content-Type",
    }
    response = client.options("/api/properties/", headers=headers)
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert response.headers.get("access-control-allow-credentials") == "true"
    assert "POST" in response.headers.get("access-control-allow-methods", "")


def test_cors_preflight_127_0_0_1(client):
    headers = {
        "Origin": "http://127.0.0.1:3000",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "Authorization",
    }
    response = client.options("/api/properties/", headers=headers)
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://127.0.0.1:3000"
    assert response.headers.get("access-control-allow-credentials") == "true"


def test_cors_disallowed_origin(client):
    headers = {
        "Origin": "http://malicious-site.com",
        "Access-Control-Request-Method": "GET",
    }
    response = client.options("/api/properties/", headers=headers)
    # Disallowed origin must not receive allow-origin header for malicious-site.com
    assert response.headers.get("access-control-allow-origin") != "http://malicious-site.com"


def test_cors_authenticated_get_both_origins(client, auth_headers):
    for origin in ["http://localhost:3000", "http://127.0.0.1:3000"]:
        headers = auth_headers(email=f"cors_{origin.replace(':', '_').replace('/', '_')}@example.com")
        headers["Origin"] = origin

        response = client.get("/api/auth/me", headers=headers)
        assert response.status_code == 200
        assert response.headers.get("access-control-allow-origin") == origin
        assert response.headers.get("access-control-allow-credentials") == "true"
