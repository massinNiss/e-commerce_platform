"""
Interaction model for tracking user-product interactions
"""

import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from enum import Enum

from sqlalchemy import String, DateTime, Float, ForeignKey, func, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from src.models.database import Base


class InteractionType(str, Enum):
    """Types of user interactions"""
    VIEW = "view"
    CLICK = "click"
    CART = "cart"
    PURCHASE = "purchase"
    FAVORITE = "favorite"
    SEARCH = "search"
    REMOVE_CART = "remove_cart"
    UNFAVORITE = "unfavorite"


# Interaction weights for scoring
INTERACTION_WEIGHTS = {
    InteractionType.VIEW: 1.0,
    InteractionType.CLICK: 1.5,
    InteractionType.CART: 3.0,
    InteractionType.PURCHASE: 5.0,
    InteractionType.FAVORITE: 4.0,
    InteractionType.SEARCH: 0.5,
    InteractionType.REMOVE_CART: -1.0,
    InteractionType.UNFAVORITE: -2.0,
}


class Interaction(Base):
    """User-Product interaction model"""
    
    __tablename__ = "interactions"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False
    )
    interaction_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )
    weight: Mapped[float] = mapped_column(Float, default=1.0)
    extra_data: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    session_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    
    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="interactions")
    product: Mapped["Product"] = relationship("Product", back_populates="interactions")
    
    # Indexes for efficient querying
    __table_args__ = (
        Index("idx_user_interactions", "user_id", "created_at"),
        Index("idx_product_interactions", "product_id", "created_at"),
        Index("idx_interaction_type", "interaction_type"),
    )
    
    def __repr__(self) -> str:
        return f"<Interaction(user={self.user_id}, product={self.product_id}, type={self.interaction_type})>"
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "product_id": str(self.product_id),
            "interaction_type": self.interaction_type,
            "weight": self.weight,
            "extra_data": self.extra_data,
            "session_id": self.session_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
    
    @classmethod
    def get_weight_for_type(cls, interaction_type: str) -> float:
        """Get the weight for an interaction type"""
        try:
            return INTERACTION_WEIGHTS.get(InteractionType(interaction_type), 1.0)
        except ValueError:
            return 1.0
