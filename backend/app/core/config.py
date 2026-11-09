from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    frontend_origin: str = "http://localhost:3000"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    database_url: str = "sqlite:///./dev.db"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    secret_key: str = "change-this-development-secret"
    access_token_expire_minutes: int = 30

    # AI Investment Advisor Configuration
    gemini_api_key: str | None = None
    openai_api_key: str | None = None
    ai_provider: str = "auto"
    ai_model: str = "gemini-1.5-flash"
    ai_timeout_seconds: float = 30.0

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
