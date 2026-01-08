"""
Product model for the recommendation service
"""

import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List
from decimal import Decimal

from sqlalchemy import String, DateTime, Numeric, BigInteger, func, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from src.models.database import Base


class Product(Base):
    """Product model - synced from Product Service"""
    
    __tablename__ = "products"
    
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
    name: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    subcategory: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    brand: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    price: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    attributes: Mapped[Dict[str, Any]] = mapped_column(
        JSONB,
        default=dict,
        server_default="{}"
    )
    embedding_id: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    is_active: Mapped[bool] = mapped_column(default=True, server_default="true")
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
        back_populates="product",
        lazy="selectin"
    )
    feedback: Mapped[List["Feedback"]] = relationship(
        "Feedback",
        back_populates="product",
        lazy="selectin"
    )
    
    def __repr__(self) -> str:
        return f"<Product(id={self.id}, name={self.name})>"
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": str(self.id),
            "external_id": self.external_id,
            "name": self.name,
            "description": self.description,
            "category": self.category,
            "subcategory": self.subcategory,
            "brand": self.brand,
            "price": float(self.price) if self.price else None,
            "attributes": self.attributes,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
    
    def get_text_for_embedding(self) -> str:
        """Get concatenated text for embedding generation"""
        parts = [self.name]
        if self.description:
            parts.append(self.description)
        if self.category:
            parts.append(f"Category: {self.category}")
        if self.brand:
            parts.append(f"Brand: {self.brand}")
        return " ".join(parts)
