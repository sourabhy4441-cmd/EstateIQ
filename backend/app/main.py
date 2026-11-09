from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from sqlalchemy import inspect, text

from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.property import router as property_router
from app.api.routes.analysis import router as analysis_router
from app.api.routes.ai import router as ai_router
from app.api.routes.favorite import router as favorite_router
from app.api.routes.report import router as report_router
from app.core.config import settings
from app.database import engine, Base
from app import models


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response


def _safe_upgrade_schema(engine_instance):
    """Safely adds missing columns to existing tables without dropping or resetting data."""
    try:
        inspector = inspect(engine_instance)
        table_names = inspector.get_table_names()
        if "investment_analyses" in table_names:
            existing_cols = {col["name"] for col in inspector.get_columns("investment_analyses")}
            columns_to_add = {
                "user_id": "INTEGER",
                "purchase_price": "FLOAT DEFAULT 0.0",
                "down_payment": "FLOAT DEFAULT 0.0",
                "interest_rate": "FLOAT DEFAULT 0.0",
                "loan_tenure_years": "INTEGER DEFAULT 0",
                "monthly_rent": "FLOAT DEFAULT 0.0",
                "vacancy_rate": "FLOAT DEFAULT 0.0",
                "maintenance_monthly": "FLOAT DEFAULT 0.0",
                "property_tax_annual": "FLOAT DEFAULT 0.0",
                "insurance_annual": "FLOAT DEFAULT 0.0",
                "other_expenses_monthly": "FLOAT DEFAULT 0.0",
                "annual_appreciation_rate": "FLOAT DEFAULT 5.0",
                "annual_rent_growth_rate": "FLOAT DEFAULT 3.0",
                "annual_expense_growth_rate": "FLOAT DEFAULT 3.0",
                "total_interest_payable": "FLOAT DEFAULT 0.0",
                "total_loan_repayment": "FLOAT DEFAULT 0.0",
                "gross_rental_yield": "FLOAT DEFAULT 0.0",
                "net_operating_income": "FLOAT DEFAULT 0.0",
                "net_rental_yield": "FLOAT DEFAULT 0.0",
                "cap_rate": "FLOAT DEFAULT 0.0",
                "annual_cash_flow": "FLOAT DEFAULT 0.0",
                "total_cash_invested": "FLOAT DEFAULT 0.0",
                "cash_on_cash_return": "FLOAT DEFAULT 0.0",
            }
            with engine_instance.connect() as conn:
                for col, col_type in columns_to_add.items():
                    if col not in existing_cols:
                        conn.execute(text(f"ALTER TABLE investment_analyses ADD COLUMN {col} {col_type};"))
                conn.commit()
    except Exception:
        # Non-blocking for in-memory SQLite test runners or offline dev DB
        pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create missing tables safely (including AI models)
    Base.metadata.create_all(bind=engine)
    # Safely ensure table column compatibility
    _safe_upgrade_schema(engine)
    yield


app = FastAPI(
    title="EstateIQ – Real Estate Investment Advisor API",
    description="Enterprise API for real estate property management, quantitative financial modeling, and AI investment analytics.",
    version="1.0.0",
    lifespan=lifespan,
)

# 1. Security Headers Middleware
app.add_middleware(SecurityHeadersMiddleware)

# 2. CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(property_router, prefix="/api")
app.include_router(analysis_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(favorite_router, prefix="/api")
app.include_router(report_router, prefix="/api")


@app.get("/", tags=["root"])
def root():
    return {
        "message": "EstateIQ – Real Estate Investment Advisor API",
        "version": "1.0.0",
        "status": "operational",
        "phase": "Phase 6: Production Ready",
    }
