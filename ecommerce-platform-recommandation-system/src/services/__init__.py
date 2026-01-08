"""Services package initialization"""

from src.services.cache_service import CacheService, cache_service
from src.services.recommendation_service import RecommendationService, get_recommendation_service
from src.services.trending_service import TrendingService, get_trending_service
from src.services.event_service import EventService, get_event_service

__all__ = [
    "CacheService",
    "cache_service",
    "RecommendationService",
    "get_recommendation_service",
    "TrendingService",
    "get_trending_service",
    "EventService",
    "get_event_service",
]
