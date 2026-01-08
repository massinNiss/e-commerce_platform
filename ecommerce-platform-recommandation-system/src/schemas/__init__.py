"""Schemas package initialization"""

from src.schemas.common import (
    BaseResponse,
    ErrorResponse,
    ErrorDetail,
    DataResponse,
    PaginatedResponse,
    PaginationInfo,
    MetaInfo,
)
from src.schemas.recommendation import (
    RecommendationItem,
    ProductMetadata,
    UserRecommendationRequest,
    UserRecommendationResponse,
    SimilarProductRequest,
    SimilarProductResponse,
    TrendingRequest,
    TrendingResponse,
    TrendingProductItem,
)
from src.schemas.feedback import (
    FeedbackRequest,
    FeedbackResponse,
    FeedbackContext,
)
from src.schemas.event import (
    UserEvent,
    EventsRequest,
    EventsResponse,
    EventMetadata,
)

__all__ = [
    "BaseResponse",
    "ErrorResponse",
    "ErrorDetail",
    "DataResponse",
    "PaginatedResponse",
    "PaginationInfo",
    "MetaInfo",
    "RecommendationItem",
    "ProductMetadata",
    "UserRecommendationRequest",
    "UserRecommendationResponse",
    "SimilarProductRequest",
    "SimilarProductResponse",
    "TrendingRequest",
    "TrendingResponse",
    "TrendingProductItem",
    "FeedbackRequest",
    "FeedbackResponse",
    "FeedbackContext",
    "UserEvent",
    "EventsRequest",
    "EventsResponse",
    "EventMetadata",
]
