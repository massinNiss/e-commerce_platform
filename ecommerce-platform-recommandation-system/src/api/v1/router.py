"""
API v1 router combining all endpoints
"""

from fastapi import APIRouter

from src.api.v1.recommendations import router as recommendations_router
from src.api.v1.trending import router as trending_router
from src.api.v1.feedback import router as feedback_router
from src.api.v1.events import router as events_router
from src.api.v1.admin import router as admin_router

api_router = APIRouter()

# Include all routers
api_router.include_router(
    recommendations_router,
    prefix="/recommendations",
)

api_router.include_router(
    trending_router,
    prefix="/trending",
)

api_router.include_router(
    feedback_router,
    prefix="/feedback",
)

api_router.include_router(
    events_router,
    prefix="/events",
)

api_router.include_router(
    admin_router,
    prefix="",  # Admin routes are prefixed in the router itself
)

