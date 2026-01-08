"""Models package initialization"""

from src.models.database import Base, get_db, init_db, close_db
from src.models.user import User
from src.models.product import Product
from src.models.interaction import Interaction, InteractionType, INTERACTION_WEIGHTS
from src.models.feedback import Feedback, RecommendationHistory, MLModel

__all__ = [
    "Base",
    "get_db",
    "init_db",
    "close_db",
    "User",
    "Product",
    "Interaction",
    "InteractionType",
    "INTERACTION_WEIGHTS",
    "Feedback",
    "RecommendationHistory",
    "MLModel",
]
