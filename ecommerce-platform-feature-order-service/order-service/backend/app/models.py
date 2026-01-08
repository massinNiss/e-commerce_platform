"""Database models for Order Service"""
import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import JSON
from sqlmodel import SQLModel, Field, Relationship


def get_current_datetime() -> datetime:
    """Get current UTC datetime"""
    return datetime.now(timezone.utc)


# ============================================================================
# ENUMS
# ============================================================================

class OrderStatusEnum:
    PENDING = "pending"
    PROCESSING = "processing"
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"
    RETURNED = "returned"


class PaymentStatusEnum:
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"


class ShipmentStatusEnum:
    PENDING = "pending"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"
    FAILED = "failed"


# ============================================================================
# DATABASE MODELS
# ============================================================================

class Order(SQLModel, table=True):
    """Order database model"""
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(index=True)
    status: str = Field(default=OrderStatusEnum.PENDING)
    payment_status: str = Field(default=PaymentStatusEnum.PENDING)
    total_amount: float
    tax_amount: float = Field(default=0.0)
    shipping_amount: float = Field(default=0.0)
    discount_amount: float = Field(default=0.0)
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=get_current_datetime)
    updated_at: datetime = Field(default_factory=get_current_datetime)
    
    # Relationships
    items: list["OrderItem"] = Relationship(back_populates="order", cascade_delete=True)
    shipping_address: Optional["ShippingAddress"] = Relationship(back_populates="order", cascade_delete=True)
    shipments: list["Shipment"] = Relationship(back_populates="order", cascade_delete=True)


class OrderItem(SQLModel, table=True):
    """Order item database model"""
    __tablename__ = "order_item"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    order_id: uuid.UUID = Field(foreign_key="order.id")
    product_id: str = Field(index=True)
    product_name: str
    quantity: int
    unit_price: float
    subtotal: float
    product_metadata: Optional[dict] = Field(default=None, sa_type=JSON)
    created_at: datetime = Field(default_factory=get_current_datetime)
    
    # Relationships
    order: Optional[Order] = Relationship(back_populates="items")


class ShippingAddress(SQLModel, table=True):
    """Shipping address database model"""
    __tablename__ = "shipping_address"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    order_id: uuid.UUID = Field(foreign_key="order.id")
    recipient_name: str
    phone_number: Optional[str] = None
    street_address: str
    city: str
    state: Optional[str] = None
    postal_code: str
    country: str
    created_at: datetime = Field(default_factory=get_current_datetime)
    updated_at: datetime = Field(default_factory=get_current_datetime)
    
    # Relationships
    order: Optional[Order] = Relationship(back_populates="shipping_address")


class Shipment(SQLModel, table=True):
    """Shipment database model"""
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    order_id: uuid.UUID = Field(foreign_key="order.id")
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    status: str = Field(default=ShipmentStatusEnum.PENDING)
    estimated_delivery: Optional[datetime] = None
    shipped_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=get_current_datetime)
    updated_at: datetime = Field(default_factory=get_current_datetime)
    
    # Relationships
    order: Optional[Order] = Relationship(back_populates="shipments")


# ============================================================================
# API SCHEMAS (no table=True)
# ============================================================================

class OrderCreate(SQLModel):
    """Order creation input"""
    user_id: Optional[uuid.UUID] = None
    total_amount: float
    tax_amount: float = 0.0
    shipping_amount: float = 0.0
    discount_amount: float = 0.0
    notes: Optional[str] = None
    status: Optional[str] = None  # If not provided, defaults to 'pending'
    payment_status: Optional[str] = None  # If not provided, defaults to 'pending'
    items: list["OrderItemCreate"] = []


class OrderUpdate(SQLModel):
    """Order update input"""
    status: Optional[str] = None
    payment_status: Optional[str] = None
    notes: Optional[str] = None


class OrderPublic(SQLModel):
    """Order response"""
    id: uuid.UUID
    user_id: uuid.UUID
    status: str
    payment_status: str
    total_amount: float
    tax_amount: float
    shipping_amount: float
    discount_amount: float
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime


class OrdersPublic(SQLModel):
    """Multiple orders response"""
    data: list[OrderPublic]
    count: int


class OrderItemCreate(SQLModel):
    """Order item creation input"""
    product_id: str = Field(index=True)
    product_name: str
    quantity: int
    unit_price: float
    subtotal: float
    product_metadata: Optional[dict] = None


class OrderItemPublic(SQLModel):
    """Order item response"""
    id: uuid.UUID
    order_id: uuid.UUID
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    subtotal: float
    product_metadata: Optional[dict]
    created_at: datetime


class OrderItemsPublic(SQLModel):
    """Multiple order items response"""
    data: list[OrderItemPublic]
    count: int


class ShippingAddressCreate(SQLModel):
    """Shipping address creation input"""
    recipient_name: str
    phone_number: Optional[str] = None
    street_address: str
    city: str
    state: Optional[str] = None
    postal_code: str
    country: str


class ShippingAddressUpdate(SQLModel):
    """Shipping address update input"""
    recipient_name: Optional[str] = None
    phone_number: Optional[str] = None
    street_address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None


class ShippingAddressPublic(SQLModel):
    """Shipping address response"""
    id: uuid.UUID
    order_id: uuid.UUID
    recipient_name: str
    phone_number: Optional[str]
    street_address: str
    city: str
    state: Optional[str]
    postal_code: str
    country: str
    created_at: datetime
    updated_at: datetime


class ShipmentCreate(SQLModel):
    """Shipment creation input"""
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    estimated_delivery: Optional[datetime] = None


class ShipmentUpdate(SQLModel):
    """Shipment update input"""
    status: Optional[str] = None
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    estimated_delivery: Optional[datetime] = None


class ShipmentPublic(SQLModel):
    """Shipment response"""
    id: uuid.UUID
    order_id: uuid.UUID
    tracking_number: Optional[str]
    carrier: Optional[str]
    status: str
    estimated_delivery: Optional[datetime]
    shipped_at: Optional[datetime]
    delivered_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


# ============================================================================
# GENERIC MODELS
# ============================================================================

class Message(SQLModel):
    """Generic message response"""
    message: str


class HealthCheck(SQLModel):
    """Health check response"""
    status: str
    service: str
    version: str
