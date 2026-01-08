"""API package initialization"""

from src.api.dependencies import (
    get_db_session,
    get_request_id,
    get_recommendation_svc,
    get_trending_svc,
    get_event_svc,
)
from src.api.middleware import RequestLoggingMiddleware, MetricsMiddleware

__all__ = [
    "get_db_session",
    "get_request_id",
    "get_recommendation_svc",
    "get_trending_svc",
    "get_event_svc",
    "RequestLoggingMiddleware",
    "MetricsMiddleware",
]
