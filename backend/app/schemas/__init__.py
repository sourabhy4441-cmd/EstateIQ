from app.schemas.user import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse,
)
from app.schemas.property import (
    PropertyCreate,
    PropertyUpdate,
    PropertyResponse,
)
from app.schemas.analysis import (
    AnalysisCalculateRequest,
    AnalysisCalculateResponse,
    AnalysisCreate,
    AnalysisUpdate,
    AnalysisResponse,
    ScenarioProjectionItem,
)
from app.schemas.ai import (
    PropertyEvaluationRequest,
    PropertyEvaluationResponse,
    PropertyComparisonRequest,
    PropertyComparisonResponse,
    AdvisorChatRequest,
    AdvisorChatResponse,
    AIStatusResponse,
)
from app.schemas.favorite import (
    FavoriteCreate,
    FavoriteResponse,
    FavoriteCheckResponse,
)
from app.schemas.report import (
    ReportDataResponse,
)

UserCreate = UserRegister

__all__ = [
    "UserRegister",
    "UserCreate",
    "UserLogin",
    "UserResponse",
    "TokenResponse",
    "PropertyCreate",
    "PropertyUpdate",
    "PropertyResponse",
    "AnalysisCalculateRequest",
    "AnalysisCalculateResponse",
    "AnalysisCreate",
    "AnalysisUpdate",
    "AnalysisResponse",
    "ScenarioProjectionItem",
    "PropertyEvaluationRequest",
    "PropertyEvaluationResponse",
    "PropertyComparisonRequest",
    "PropertyComparisonResponse",
    "AdvisorChatRequest",
    "AdvisorChatResponse",
    "AIStatusResponse",
    "FavoriteCreate",
    "FavoriteResponse",
    "FavoriteCheckResponse",
    "ReportDataResponse",
]
