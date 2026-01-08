"""
User model for the recommendation service
"""

import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List

from sqlalchemy import String, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from src.models.database import Base


class User(Base):
    """User model - synced from Auth Service"""
    
    __tablename__ = "users"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    external_id: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    preferences: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
    
    # Relationships
    interactions: Mapped[List["Interaction"]] = relationship(
        "Interaction",
        back_populates="user",
        lazy="selectin"
    )
    feedback: Mapped[List["Feedback"]] = relationship(
        "Feedback",
        back_populates="user",
        lazy="selectin"
    )
    recommendation_history: Mapped[List["RecommendationHistory"]] = relationship(
        "RecommendationHistory",
        back_populates="user",
        lazy="selectin"
    )
    
    def __repr__(self) -> str:
        return f"<User(id={self.id}, external_id={self.external_id})>"
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": str(self.id),
            "external_id": self.external_id,
            "email": self.email,
            "preferences": self.preferences,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
