def test_user_registration_success(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "newuser@example.com", "password": "securepassword123"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert "id" in data
    assert "password" not in data
    assert "hashed_password" not in data


def test_user_registration_duplicate_email(client, create_user):
    create_user(email="duplicate@example.com", password="password123")
    response = client.post(
        "/api/auth/register",
        json={"email": "duplicate@example.com", "password": "password123"},
    )
    assert response.status_code == 409
    assert "already registered" in response.json()["detail"].lower()


def test_user_registration_invalid_password(client):
    # Password too short (< 8 chars)
    response = client.post(
        "/api/auth/register",
        json={"email": "short@example.com", "password": "short"},
    )
    assert response.status_code == 422


def test_login_success(client, create_user):
    create_user(email="loginuser@example.com", password="mypassword123")
    response = client.post(
        "/api/auth/login",
        data={"username": "loginuser@example.com", "password": "mypassword123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"].lower() == "bearer"


def test_login_invalid_password(client, create_user):
    create_user(email="wrongpass@example.com", password="correctpassword123")
    response = client.post(
        "/api/auth/login",
        data={"username": "wrongpass@example.com", "password": "incorrectpassword"},
    )
    assert response.status_code == 401
    assert "invalid" in response.json()["detail"].lower()


def test_login_nonexistent_user(client):
    response = client.post(
        "/api/auth/login",
        data={"username": "doesnotexist@example.com", "password": "password123"},
    )
    assert response.status_code == 401
    assert "invalid" in response.json()["detail"].lower()


def test_get_me_unauthorized_without_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_get_me_unauthorized_with_invalid_token(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.fake.token"},
    )
    assert response.status_code == 401


def test_get_me_authorized_with_valid_token(client, auth_headers):
    headers = auth_headers(email="profileuser@example.com", password="securepassword123")
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "profileuser@example.com"
    assert "id" in data
