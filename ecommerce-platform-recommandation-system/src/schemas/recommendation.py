"""
Recommendation-related Pydantic schemas
"""

from typing import Any, Dict, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, field_validator
from uuid import UUID


class ProductMetadata(BaseModel):
    """Product metadata in recommendations"""
    name: str
    price: Optional[float] = None
    category: Optional[str] = None
    brand: Optional[str] = None
    image_url: Optional[str] = None


class RecommendationItem(BaseModel):
    """Single recommendation item"""
    product_id: str
    score: float = Field(ge=0.0, le=1.0)
    reason: Optional[str] = None
    metadata: Optional[ProductMetadata] = None
    position: Optional[int] = None


class UserRecommendationRequest(BaseModel):
    """Request parameters for user recommendations (query params)"""
    limit: int = Field(default=10, ge=1, le=100)
    context: str = Field(default="home")
    exclude: Optional[List[str]] = None
    include_metadata: bool = True


class UserRecommendationResponse(BaseModel):
    """Response for user recommendations"""
    user_id: str
    recommendations: List[RecommendationItem]
    model_version: Optional[str] = None
    algorithm: Optional[str] = None
    generated_at: datetime = Field(default_factory=datetime.utcnow)


class SimilarProductRequest(BaseModel):
    """Request parameters for similar products"""
    limit: int = Field(default=8, ge=1, le=50)
    include_metadata: bool = True


class SimilarProductResponse(BaseModel):
    """Response for similar products"""
    product_id: str
    similar_products: List[RecommendationItem]
    algorithm: str = "content_based"


class TrendingRequest(BaseModel):
    """Request parameters for trending products"""
    category: Optional[str] = None
    period: str = Field(default="24h")
    limit: int = Field(default=20, ge=1, le=100)
    
    @field_validator("period")
    @classmethod
    def validate_period(cls, v: str) -> str:
        valid_periods = ["1h", "6h", "12h", "24h", "7d", "30d"]
        if v not in valid_periods:
            raise ValueError(f"Period must be one of: {valid_periods}")
        return v


class TrendingProductItem(BaseModel):
    """Trending product item"""
    product_id: str
    trend_score: float
    interaction_count: int
    metadata: Optional[ProductMetadata] = None


class TrendingResponse(BaseModel):
    """Response for trending products"""
    period: str
    category: Optional[str] = None
    products: List[TrendingProductItem]


class RecommendationContext(BaseModel):
    """Context for generating recommendations"""
    page: str = "home"
    session_id: Optional[str] = None
    device: Optional[str] = None
    recently_viewed: Optional[List[str]] = None
    cart_items: Optional[List[str]] = None


class BatchRecommendationRequest(BaseModel):
    """Request for batch recommendations"""
    user_ids: List[str] = Field(max_length=100)
    limit: int = Field(default=10, ge=1, le=50)
    context: str = "home"
