from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum

class PaymentStatus(str, Enum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    REFUNDED = "REFUNDED"

class PaymentCreate(BaseModel):
    order_id: str
    user_id: str
    email: str # Added email for notifications
    amount: float
    currency: str = "USD"
    payment_method_id: str # Token from frontend

class PaymentResponse(BaseModel):
    id: int
    order_id: str
    user_id: str
    amount: float
    currency: str
    status: PaymentStatus
    created_at: datetime

    class Config:
        from_attributes = True

class TransactionResponse(BaseModel):
    id: int
    payment_id: int
    type: str
    amount: float
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class RefundCreate(BaseModel):
    amount: Optional[float] = None # If None, full refund
    reason: Optional[str] = None

class RefundResponse(BaseModel):
    id: int
    payment_id: int
    amount: float
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
