"""
Recommendations API endpoints
"""

from typing import List, Optional
from datetime import datetime

from fastapi import APIRouter, Depends, Query, HTTPException, status

from src.api.dependencies import get_recommendation_svc, get_request_id
from src.services.recommendation_service import RecommendationService
from src.schemas.common import DataResponse, ErrorResponse, MetaInfo
from src.schemas.recommendation import (
    UserRecommendationResponse,
    SimilarProductResponse,
    RecommendationItem,
)
from src.core.exceptions import UserNotFoundError, ProductNotFoundError
from src.core.logging import get_logger

logger = get_logger(__name__)

router = APIRouter(tags=["Recommendations"])


@router.get(
    "/user/{user_id}",
    response_model=DataResponse[UserRecommendationResponse],
    responses={
        404: {"model": ErrorResponse, "description": "User not found"},
        500: {"model": ErrorResponse, "description": "Internal server error"},
    },
    summary="Get personalized recommendations",
    description="""
    Get personalized product recommendations for a user.
    
    The hybrid recommendation engine combines:
    - **Content-based filtering**: Products similar to user's past interactions
    - **Collaborative filtering**: Products popular with similar users
    - **Popularity**: Trending products
    - **Freshness**: New product boost
    
    Context options:
    - `home`: Home page recommendations
    - `cart`: Cart page recommendations (complementary products)
    - `product_page`: Product detail page recommendations
    """
)
async def get_user_recommendations(
    user_id: str,
    limit: int = Query(default=10, ge=1, le=100, description="Number of recommendations"),
    context: str = Query(default="home", description="Recommendation context"),
    exclude: Optional[List[str]] = Query(default=None, description="Product IDs to exclude"),
    include_metadata: bool = Query(default=True, description="Include product metadata"),
    request_id: str = Depends(get_request_id),
    service: RecommendationService = Depends(get_recommendation_svc),
):
    """Get personalized recommendations for a user"""
    start_time = datetime.utcnow()
    
    try:
        recommendations = await service.get_user_recommendations(
            user_id=user_id,
            limit=limit,
            context=context,
            exclude=exclude,
            include_metadata=include_metadata
        )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        
        return DataResponse(
            success=True,
            data=recommendations,
            meta=MetaInfo(
                request_id=request_id,
                latency_ms=round(elapsed, 2)
            )
        )
        
    except UserNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": e.code, "message": e.message}
        )
    except Exception as e:
        logger.error("Failed to get recommendations", user_id=user_id, error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": str(e)}
        )


@router.get(
    "/product/{product_id}",
    response_model=DataResponse[SimilarProductResponse],
    responses={
        404: {"model": ErrorResponse, "description": "Product not found"},
        500: {"model": ErrorResponse, "description": "Internal server error"},
    },
    summary="Get similar products",
    description="""
    Get products similar to a given product.
    
    Uses content-based filtering with product embeddings and cosine similarity.
    Perfect for "Customers also viewed" or "Similar items" sections.
    """
)
async def get_similar_products(
    product_id: str,
    limit: int = Query(default=8, ge=1, le=50, description="Number of similar products"),
    include_metadata: bool = Query(default=True, description="Include product metadata"),
    request_id: str = Depends(get_request_id),
    service: RecommendationService = Depends(get_recommendation_svc),
):
    """Get similar products"""
    start_time = datetime.utcnow()
    
    try:
        similar = await service.get_similar_products(
            product_id=product_id,
            limit=limit,
            include_metadata=include_metadata
        )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        
        return DataResponse(
            success=True,
            data=similar,
            meta=MetaInfo(
                request_id=request_id,
                latency_ms=round(elapsed, 2)
            )
        )
        
    except ProductNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": e.code, "message": e.message}
        )
    except Exception as e:
        logger.error("Failed to get similar products", product_id=product_id, error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": str(e)}
        )
