"""
Feedback and recommendation history models
"""

import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List

from sqlalchemy import String, DateTime, Float, Integer, ForeignKey, func, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY

from src.models.database import Base


class RecommendationHistory(Base):
    """History of recommendations served to users"""
    
    __tablename__ = "recommendation_history"
    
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
    product_ids: Mapped[List[str]] = mapped_column(
        ARRAY(String),
        nullable=False
    )
    scores: Mapped[Optional[List[float]]] = mapped_column(
        ARRAY(Float),
        nullable=True
    )
    context: Mapped[str] = mapped_column(String(100), default="home")
    model_version: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    algorithm: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    extra_data: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    
    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="recommendation_history")
    feedback: Mapped[List["Feedback"]] = relationship(
        "Feedback",
        back_populates="recommendation",
        lazy="selectin"
    )
    
    __table_args__ = (
        Index("idx_rec_history_user", "user_id", "created_at"),
    )
    
    def __repr__(self) -> str:
        return f"<RecommendationHistory(id={self.id}, user={self.user_id})>"


class Feedback(Base):
    """User feedback on recommendations"""
    
    __tablename__ = "feedback"
    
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
    recommendation_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("recommendation_history.id", ondelete="SET NULL"),
        nullable=True
    )
    feedback_type: Mapped[str] = mapped_column(String(50), nullable=False)
    rating: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    position: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    context: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    
    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="feedback")
    product: Mapped["Product"] = relationship("Product", back_populates="feedback")
    recommendation: Mapped[Optional["RecommendationHistory"]] = relationship(
        "RecommendationHistory",
        back_populates="feedback"
    )
    
    __table_args__ = (
        Index("idx_feedback_user", "user_id", "created_at"),
        Index("idx_feedback_product", "product_id"),
    )
    
    def __repr__(self) -> str:
        return f"<Feedback(id={self.id}, type={self.feedback_type})>"


class MLModel(Base):
    """ML model metadata and versioning"""
    
    __tablename__ = "ml_models"
    
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    version: Mapped[str] = mapped_column(String(50), nullable=False)
    model_type: Mapped[str] = mapped_column(String(50), nullable=False)
    artifact_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    metrics: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    hyperparameters: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    is_active: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    
    __table_args__ = (
        Index("idx_model_active", "name", "is_active"),
    )
    
    def __repr__(self) -> str:
        return f"<MLModel(name={self.name}, version={self.version})>"
