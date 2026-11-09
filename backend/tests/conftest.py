import os
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

# Explicitly isolate test environment from development database
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["APP_ENV"] = "testing"

from app.database import Base, get_db
from app.main import app

# In-memory SQLite database specifically for test execution
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
)


@pytest.fixture(scope="function")
def db_session():
    """Create a fresh in-memory database schema for each test."""
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def client(db_session):
    """FastAPI TestClient with overridden get_db dependency pointing to the test database."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def create_user(client):
    """Helper fixture to register a test user."""
    def _create_user(email: str = "testuser@example.com", password: str = "password123"):
        response = client.post(
            "/api/auth/register",
            json={"email": email, "password": password},
        )
        return response
    return _create_user


@pytest.fixture
def auth_headers(client, create_user):
    """Helper fixture to register, login, and obtain Authorization Bearer headers."""
    def _auth_headers(email: str = "testuser@example.com", password: str = "password123"):
        create_user(email=email, password=password)
        login_res = client.post(
            "/api/auth/login",
            data={"username": email, "password": password},
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}
    return _auth_headers
