"""
Event-related Pydantic schemas
"""

from typing import Any, Dict, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, field_validator


class EventMetadata(BaseModel):
    """Metadata for an event"""
    source: Optional[str] = None
    session_id: Optional[str] = None
    device: Optional[str] = None
    page: Optional[str] = None
    position: Optional[int] = None
    search_query: Optional[str] = None
    referrer: Optional[str] = None


class UserEvent(BaseModel):
    """Single user event"""
    user_id: str
    product_id: str
    event_type: str = Field(description="Type: view, click, cart, purchase, favorite, search")
    timestamp: Optional[datetime] = Field(default_factory=datetime.utcnow)
    metadata: Optional[EventMetadata] = None
    
    @field_validator("event_type")
    @classmethod
    def validate_event_type(cls, v: str) -> str:
        valid_types = [
            "view", "click", "cart", "purchase", "favorite",
            "search", "remove_cart", "unfavorite", "share"
        ]
        if v not in valid_types:
            raise ValueError(f"Event type must be one of: {valid_types}")
        return v


class EventsRequest(BaseModel):
    """Request for ingesting events"""
    events: List[UserEvent] = Field(max_length=500)


class EventsResponse(BaseModel):
    """Response for event ingestion"""
    events_accepted: int
    events_rejected: int
    batch_id: str
    processing_time_ms: Optional[float] = None


class ProductEvent(BaseModel):
    """Product-related event from Product Service"""
    event_type: str = Field(description="Type: created, updated, deleted")
    product_id: str
    data: Dict[str, Any]
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class OrderEvent(BaseModel):
    """Order-related event from Order Service"""
    event_type: str = Field(description="Type: completed, cancelled, refunded")
    order_id: str
    user_id: str
    items: List[Dict[str, Any]]
    total_amount: float
    timestamp: datetime = Field(default_factory=datetime.utcnow)
