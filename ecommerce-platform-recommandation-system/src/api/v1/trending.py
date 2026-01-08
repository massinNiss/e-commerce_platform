"""
Trending products API endpoints
"""

from typing import Optional
from datetime import datetime

from fastapi import APIRouter, Depends, Query, HTTPException, status

from src.api.dependencies import get_trending_svc, get_request_id
from src.services.trending_service import TrendingService
from src.schemas.common import DataResponse, MetaInfo
from src.schemas.recommendation import TrendingResponse
from src.core.logging import get_logger

logger = get_logger(__name__)

router = APIRouter(tags=["Trending"])


@router.get(
    "",
    response_model=DataResponse[TrendingResponse],
    summary="Get trending products",
    description="""
    Get trending products based on recent user interactions.
    
    Period options:
    - `1h`: Last hour
    - `6h`: Last 6 hours
    - `12h`: Last 12 hours
    - `24h`: Last 24 hours (default)
    - `7d`: Last 7 days
    - `30d`: Last 30 days
    
    Optionally filter by category.
    """
)
async def get_trending(
    category: Optional[str] = Query(default=None, description="Filter by category"),
    period: str = Query(
        default="24h",
        regex="^(1h|6h|12h|24h|7d|30d)$",
        description="Time period"
    ),
    limit: int = Query(default=20, ge=1, le=100, description="Number of products"),
    request_id: str = Depends(get_request_id),
    service: TrendingService = Depends(get_trending_svc),
):
    """Get trending products"""
    start_time = datetime.utcnow()
    
    try:
        trending = await service.get_trending(
            category=category,
            period=period,
            limit=limit
        )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        
        response = TrendingResponse(
            period=period,
            category=category,
            products=trending
        )
        
        return DataResponse(
            success=True,
            data=response,
            meta=MetaInfo(
                request_id=request_id,
                latency_ms=round(elapsed, 2)
            )
        )
        
    except Exception as e:
        logger.error("Failed to get trending", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": str(e)}
        )
