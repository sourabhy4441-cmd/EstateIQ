from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    pass


# Production safeguard: Validate that SQLite is never used in production
if settings.app_env.lower() in ("production", "prod"):
    if not settings.database_url or "sqlite" in settings.database_url.lower():
        raise RuntimeError(
            "Production database configuration error: SQLite is strictly forbidden in production. "
            "A valid PostgreSQL DATABASE_URL using 'postgresql+psycopg://' is required."
        )
    if not settings.database_url.startswith("postgresql+psycopg://"):
        raise RuntimeError(
            "Production database configuration error: DATABASE_URL must use Psycopg 3 ('postgresql+psycopg://')."
        )

connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    connect_args=connect_args,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
