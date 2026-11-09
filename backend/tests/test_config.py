import pytest
from pydantic import ValidationError
from app.core.config import Settings


def test_development_config_allows_sqlite_and_dev_secret():
    """Development and testing modes should allow default SQLite and development secrets."""
    dev_settings = Settings(
        app_env="development",
        database_url="sqlite:///./dev.db",
        secret_key="change-this-development-secret",
        _env_file=None,
    )
    assert dev_settings.app_env == "development"
    assert dev_settings.database_url == "sqlite:///./dev.db"
    assert dev_settings.secret_key == "change-this-development-secret"
    assert "http://localhost:3000" in dev_settings.allowed_origins
    assert "http://127.0.0.1:3000" in dev_settings.allowed_origins


def test_testing_config_allows_in_memory_sqlite():
    """Testing mode must allow in-memory SQLite for test harnesses."""
    test_settings = Settings(
        app_env="testing",
        database_url="sqlite:///:memory:",
        secret_key="change-this-development-secret",
        _env_file=None,
    )
    assert test_settings.app_env == "testing"
    assert test_settings.database_url == "sqlite:///:memory:"


def test_production_rejects_sqlite_database_url():
    """Production must strictly reject SQLite as database fallback or explicit URL."""
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            app_env="production",
            database_url="sqlite:///./dev.db",
            secret_key="a" * 48,
            _env_file=None,
        )
    error_msg = str(exc_info.value)
    assert "SQLite is strictly forbidden as a database in production" in error_msg


def test_production_rejects_non_postgresql_scheme():
    """Production must reject non-PostgreSQL database schemes."""
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            app_env="production",
            database_url="mysql://user:pass@localhost:3306/db",
            secret_key="a" * 48,
            _env_file=None,
        )
    error_msg = str(exc_info.value)
    assert "DATABASE_URL must explicitly use the Psycopg 3 driver" in error_msg


def test_production_normalizes_and_accepts_postgresql_psycopg3():
    """Production should normalize standard postgresql:// to postgresql+psycopg:// and validate."""
    strong_key = "a" * 48
    prod_settings = Settings(
        app_env="production",
        database_url="postgresql://rea_user:secure_pwd@db:5432/real_estate_advisor",
        secret_key=strong_key,
        _env_file=None,
    )
    assert prod_settings.database_url.startswith("postgresql+psycopg://")
    assert prod_settings.app_env == "production"


def test_production_rejects_default_development_secret():
    """Production must reject the default development secret."""
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            app_env="production",
            database_url="postgresql+psycopg://rea_user:secure_pwd@db:5432/real_estate_advisor",
            secret_key="change-this-development-secret",
            _env_file=None,
        )
    error_msg = str(exc_info.value)
    assert "SECRET_KEY cannot use the default development secret" in error_msg


def test_production_rejects_template_placeholder_secret():
    """Production must reject sample template placeholders."""
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            app_env="production",
            database_url="postgresql+psycopg://rea_user:secure_pwd@db:5432/real_estate_advisor",
            secret_key="replace_with_a_64_character_hex_random_secret_key",
            _env_file=None,
        )
    error_msg = str(exc_info.value)
    assert "SECRET_KEY cannot use the default development secret or template placeholders" in error_msg


def test_production_rejects_weak_secret_key():
    """Production must reject secret keys that are shorter than 32 characters."""
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            app_env="production",
            database_url="postgresql+psycopg://rea_user:secure_pwd@db:5432/real_estate_advisor",
            secret_key="short_insecure_key",
            _env_file=None,
        )
    error_msg = str(exc_info.value)
    assert "SECRET_KEY is too short" in error_msg


def test_production_valid_configuration_succeeds():
    """Production succeeds when provided with a valid PostgreSQL Psycopg 3 URL and strong secret."""
    strong_key = "8f3b9c7e1a2d4f5b6c7e8a9d0e1f2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9"
    prod_settings = Settings(
        app_env="production",
        database_url="postgresql+psycopg://rea_user:super_secret_password@db.prod:5432/estateiq_prod",
        secret_key=strong_key,
        _env_file=None,
    )
    assert prod_settings.database_url == "postgresql+psycopg://rea_user:super_secret_password@db.prod:5432/estateiq_prod"
    assert prod_settings.secret_key == strong_key


def test_secrets_concealed_from_repr():
    """Ensure secret_key and AI keys are never printed in string representations."""
    strong_key = "super_secret_key_12345678901234567890123456"
    test_settings = Settings(
        app_env="development",
        secret_key=strong_key,
        gemini_api_key="gemini_secret_key_123",
        openai_api_key="openai_secret_key_456",
        _env_file=None,
    )
    settings_repr = repr(test_settings)
    assert strong_key not in settings_repr
    assert "gemini_secret_key_123" not in settings_repr
    assert "openai_secret_key_456" not in settings_repr
