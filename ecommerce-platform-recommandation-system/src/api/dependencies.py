"""
API dependencies for FastAPI endpoints
"""

from typing import AsyncGenerator, Optional
from uuid import uuid4

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.database import get_db
from src.services.recommendation_service import RecommendationService, get_recommendation_service
from src.services.trending_service import TrendingService, get_trending_service
from src.services.event_service import EventService, get_event_service
from src.core.logging import get_logger

logger = get_logger(__name__)


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """Get database session dependency"""
    async for session in get_db():
        yield session


def get_request_id(
    x_request_id: Optional[str] = Header(None, alias="X-Request-ID")
) -> str:
    """Get or generate request ID"""
    return x_request_id or str(uuid4())


async def get_recommendation_svc(
    session: AsyncSession = Depends(get_db_session)
) -> RecommendationService:
    """Get recommendation service dependency"""
    return get_recommendation_service(session)


async def get_trending_svc(
    session: AsyncSession = Depends(get_db_session)
) -> TrendingService:
    """Get trending service dependency"""
    return get_trending_service(session)


async def get_event_svc(
    session: AsyncSession = Depends(get_db_session)
) -> EventService:
    """Get event service dependency"""
    return get_event_service(session)


async def verify_api_key(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key")
) -> Optional[str]:
    """
    Verify API key if configured.
    
    For now, this is a placeholder. In production, implement proper
    API key validation against your auth service.
    """
    # TODO: Implement API key validation
    return x_api_key


async def get_current_user_id(
    authorization: Optional[str] = Header(None)
) -> Optional[str]:
    """
    Extract user ID from authorization header.
    
    This is a simplified version. In production, validate the JWT
    token with your auth service.
    """
    if not authorization:
        return None
    
    # In production, decode and validate JWT
    # For now, just extract if it looks like a bearer token
    if authorization.startswith("Bearer "):
        # token = authorization[7:]
        # TODO: Validate token with auth service
        pass
    
    return None
