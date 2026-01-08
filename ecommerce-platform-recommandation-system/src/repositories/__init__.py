"""Repositories package initialization"""

from src.repositories.base import BaseRepository
from src.repositories.user_repository import UserRepository
from src.repositories.product_repository import ProductRepository
from src.repositories.interaction_repository import InteractionRepository
from src.repositories.recommendation_repository import (
    RecommendationRepository,
    FeedbackRepository,
    MLModelRepository,
)

__all__ = [
    "BaseRepository",
    "UserRepository",
    "ProductRepository",
    "InteractionRepository",
    "RecommendationRepository",
    "FeedbackRepository",
    "MLModelRepository",
]
