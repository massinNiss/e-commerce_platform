"""
Common Pydantic schemas used across the API
"""

from typing import Any, Dict, Generic, List, Optional, TypeVar
from datetime import datetime
from pydantic import BaseModel, Field

T = TypeVar("T")


class BaseResponse(BaseModel):
    """Base response schema"""
    success: bool = True


class ErrorDetail(BaseModel):
    """Error detail schema"""
    code: str
    message: str
    details: Dict[str, Any] = Field(default_factory=dict)


class ErrorResponse(BaseResponse):
    """Error response schema"""
    success: bool = False
    error: ErrorDetail


class MetaInfo(BaseModel):
    """Metadata for responses"""
    request_id: Optional[str] = None
    latency_ms: Optional[float] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class DataResponse(BaseResponse, Generic[T]):
    """Generic data response schema"""
    data: T
    meta: Optional[MetaInfo] = None


class PaginatedResponse(BaseResponse, Generic[T]):
    """Paginated response schema"""
    data: List[T]
    meta: Optional[MetaInfo] = None
    pagination: "PaginationInfo"


class PaginationInfo(BaseModel):
    """Pagination information"""
    page: int = 1
    page_size: int = 10
    total_items: int = 0
    total_pages: int = 0
    has_next: bool = False
    has_prev: bool = False


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    service: str
    version: str


class ReadinessResponse(BaseModel):
    """Readiness check response"""
    ready: bool
    checks: Dict[str, bool]
