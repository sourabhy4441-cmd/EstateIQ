from pathlib import Path
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Robust environment path resolution:
# Allows loading from backend/ directory, project root, or working directory
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
ROOT_DIR = BACKEND_DIR.parent

ENV_FILES = (
    str(ROOT_DIR / ".env"),
    str(BACKEND_DIR / ".env"),
    ".env",
)


class Settings(BaseSettings):
    app_env: str = "development"
    frontend_origin: str = "http://localhost:3000"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    database_url: str = "sqlite:///./dev.db"

    # Conceal secrets from repr/logging to prevent accidental exposure
    secret_key: str = Field(default="change-this-development-secret", repr=False)
    access_token_expire_minutes: int = 30

    # AI Investment Advisor Configuration
    gemini_api_key: str | None = Field(default=None, repr=False)
    openai_api_key: str | None = Field(default=None, repr=False)
    ai_provider: str = "auto"
    ai_model: str = "gemini-1.5-flash"
    ai_timeout_seconds: float = 30.0

    model_config = SettingsConfigDict(
        env_file=ENV_FILES,
        extra="ignore",
    )

    @model_validator(mode="after")
    def validate_environment(self) -> "Settings":
        env = (self.app_env or "development").strip().lower()

        # Normalize postgresql:// and postgres:// to postgresql+psycopg:// for Psycopg 3 support
        if self.database_url:
            db_url = self.database_url.strip()
            if db_url.startswith("postgresql://"):
                self.database_url = "postgresql+psycopg://" + db_url[len("postgresql://"):]
            elif db_url.startswith("postgres://"):
                self.database_url = "postgresql+psycopg://" + db_url[len("postgres://"):]

        if env in ("production", "prod"):
            # 1. Prevent SQLite fallback and require valid PostgreSQL DATABASE_URL in production
            if not self.database_url or "sqlite" in self.database_url.lower():
                raise ValueError(
                    "Production configuration error: SQLite is strictly forbidden as a database in production. "
                    "A valid PostgreSQL DATABASE_URL using 'postgresql+psycopg://' must be provided."
                )

            if not self.database_url.startswith("postgresql+psycopg://"):
                raise ValueError(
                    "Production configuration error: DATABASE_URL must explicitly use the Psycopg 3 driver "
                    "('postgresql+psycopg://user:password@host:port/dbname')."
                )

            # 2. Prevent default development secret and require a strong production SECRET_KEY
            insecure_secret_placeholders = {
                "change-this-development-secret",
                "replace_with_a_64_character_hex_random_secret_key",
                "change_this_to_a_secure_random_64_char_secret_in_production",
                "secret",
                "changeme",
                "password",
                "admin",
                "12345678",
            }
            trimmed_secret = (self.secret_key or "").strip()
            if not trimmed_secret or trimmed_secret in insecure_secret_placeholders:
                raise ValueError(
                    "Production configuration error: SECRET_KEY cannot use the default development secret "
                    "or template placeholders. A cryptographically secure SECRET_KEY must be provided."
                )

            if len(trimmed_secret) < 32:
                raise ValueError(
                    "Production configuration error: SECRET_KEY is too short. "
                    "A production SECRET_KEY must be at least 32 characters long."
                )

        return self

    @property
    def allowed_origins(self) -> list[str]:
        origins: set[str] = set()

        if self.frontend_origin:
            for item in self.frontend_origin.split(","):
                cleaned = item.strip()
                if cleaned:
                    origins.add(cleaned)

        if self.cors_origins:
            for item in self.cors_origins.split(","):
                cleaned = item.strip()
                if cleaned:
                    origins.add(cleaned)

        # In development, guarantee both localhost and 127.0.0.1 origins are allowed
        if self.app_env in ("development", "testing"):
            origins.add("http://localhost:3000")
            origins.add("http://127.0.0.1:3000")

        return sorted(list(origins))


settings = Settings()
