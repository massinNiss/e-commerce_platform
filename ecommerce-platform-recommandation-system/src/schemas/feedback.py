"""
Feedback-related Pydantic schemas
"""

from typing import Any, Dict, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, field_validator


class FeedbackContext(BaseModel):
    """Context information for feedback"""
    position: Optional[int] = None
    page: Optional[str] = None
    session_id: Optional[str] = None


class FeedbackRequest(BaseModel):
    """Request for submitting feedback"""
    user_id: str
    product_id: str
    recommendation_id: Optional[str] = None
    feedback_type: str = Field(description="Type: clicked, dismissed, purchased, rated")
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    context: Optional[FeedbackContext] = None
    
    @field_validator("feedback_type")
    @classmethod
    def validate_feedback_type(cls, v: str) -> str:
        valid_types = ["clicked", "dismissed", "purchased", "rated", "shared", "saved"]
        if v not in valid_types:
            raise ValueError(f"Feedback type must be one of: {valid_types}")
        return v


class FeedbackResponse(BaseModel):
    """Response for feedback submission"""
    feedback_id: str
    recorded_at: datetime = Field(default_factory=datetime.utcnow)


class BatchFeedbackRequest(BaseModel):
    """Request for batch feedback submission"""
    feedback: List[FeedbackRequest] = Field(max_length=100)


class BatchFeedbackResponse(BaseModel):
    """Response for batch feedback submission"""
    accepted: int
    rejected: int
    feedback_ids: List[str]
