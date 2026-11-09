from app.models.user import User
from app.models.property import Property
from app.models.analysis import InvestmentAnalysis
from app.models.ai import AIEvaluation, AIComparison, AIAdvisorChatMessage
from app.models.favorite import Favorite

__all__ = [
    "User",
    "Property",
    "InvestmentAnalysis",
    "AIEvaluation",
    "AIComparison",
    "AIAdvisorChatMessage",
    "Favorite",
]
