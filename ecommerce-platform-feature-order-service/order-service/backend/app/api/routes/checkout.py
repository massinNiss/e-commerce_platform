"""Checkout Saga - Orchestrates the entire checkout flow

This module implements the Saga pattern for checkout:
1. Create order (PENDING)
2. Process payment via Payment service
3. Update order status based on result
4. Handle rollback on failure
"""
import os
import httpx
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session
from pydantic import BaseModel, EmailStr
from typing import Optional

from app.api.deps import get_mock_user_id
from app.core.db import get_session
from app.crud import crud_order
from app.models import OrderCreate, OrderItemCreate, OrderPublic, OrderStatusEnum, PaymentStatusEnum

router = APIRouter()

# Internal service URLs
PAYMENT_SERVICE_URL = os.getenv("PAYMENT_SERVICE_URL", "http://payment-backend:8000")
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "")


class CheckoutItem(BaseModel):
    """Item in checkout request"""
    product_id: str
    product_name: str
    quantity: int
    unit_price: float
    subtotal: float
    product_metadata: Optional[dict] = None


class CheckoutRequest(BaseModel):
    """Checkout request - combines order and payment info"""
    # Order info
    items: list[CheckoutItem]
    total_amount: float
    tax_amount: float = 0.0
    shipping_amount: float = 0.0
    discount_amount: float = 0.0
    notes: Optional[str] = None
    
    # Payment info
    email: EmailStr
    payment_method_id: str


class CheckoutResponse(BaseModel):
    """Checkout response"""
    success: bool
    order_id: Optional[UUID] = None
    payment_status: str
    message: str


def get_internal_headers() -> dict:
    """Get headers for internal service calls"""
    headers = {"Content-Type": "application/json"}
    if INTERNAL_API_KEY:
        headers["X-Internal-API-Key"] = INTERNAL_API_KEY
    return headers


@router.post("/checkout", response_model=CheckoutResponse)
async def checkout(
    checkout_data: CheckoutRequest,
    user_id: UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> CheckoutResponse:
    """
    Unified checkout endpoint - Saga Pattern
    
    This endpoint orchestrates the entire checkout flow:
    1. Create order in PENDING state
    2. Call Payment service to process payment
    3. Update order status based on payment result
    4. Return unified response
    
    On failure, the order remains in PENDING/FAILED state for retry or cleanup.
    """
    order = None
    
    try:
        # STEP 1: Create Order (PENDING)
        print(f"SAGA: Starting checkout for user {user_id}", flush=True)
        
        order_items = [
            OrderItemCreate(
                product_id=item.product_id,
                product_name=item.product_name,
                quantity=item.quantity,
                unit_price=item.unit_price,
                subtotal=item.subtotal,
                product_metadata=item.product_metadata or {}
            )
            for item in checkout_data.items
        ]
        
        order_in = OrderCreate(
            user_id=user_id,
            total_amount=checkout_data.total_amount,
            tax_amount=checkout_data.tax_amount,
            shipping_amount=checkout_data.shipping_amount,
            discount_amount=checkout_data.discount_amount,
            notes=checkout_data.notes,
            items=order_items
        )
        
        order = await crud_order.create_order(db, order_in=order_in)
        print(f"SAGA: Order created with ID {order.id}", flush=True)
        
        # STEP 2: Process Payment
        print(f"SAGA: Calling Payment service for order {order.id}", flush=True)
        
        payment_data = {
            "order_id": str(order.id),
            "user_id": str(user_id),
            "email": checkout_data.email,
            "amount": checkout_data.total_amount,
            "currency": "USD",
            "payment_method_id": checkout_data.payment_method_id
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{PAYMENT_SERVICE_URL}/payments/",
                json=payment_data,
                headers=get_internal_headers()
            )
        
        # STEP 3: Update Order Based on Payment Result
        if response.status_code == 201:
            payment_result = response.json()
            print(f"SAGA: Payment successful: {payment_result}", flush=True)
            
            # Update order to PAID
            order.status = OrderStatusEnum.PROCESSING
            order.payment_status = PaymentStatusEnum.COMPLETED
            db.add(order)
            db.commit()
            db.refresh(order)
            
            return CheckoutResponse(
                success=True,
                order_id=order.id,
                payment_status="completed",
                message="Order placed successfully!"
            )
        else:
            # Payment failed
            error_detail = response.json().get("detail", "Payment processing failed")
            print(f"SAGA: Payment failed: {error_detail}", flush=True)
            
            # Update order to FAILED payment
            order.payment_status = PaymentStatusEnum.FAILED
            db.add(order)
            db.commit()
            
            return CheckoutResponse(
                success=False,
                order_id=order.id,
                payment_status="failed",
                message=f"Payment failed: {error_detail}"
            )
            
    except httpx.RequestError as e:
        # Network error - payment service unreachable
        print(f"SAGA: Payment service error: {e}", flush=True)
        
        if order:
            order.payment_status = PaymentStatusEnum.FAILED
            order.notes = f"Payment service error: {str(e)}"
            db.add(order)
            db.commit()
        
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Payment service is temporarily unavailable. Please try again."
        )
        
    except Exception as e:
        # Unexpected error
        print(f"SAGA: Unexpected error: {e}", flush=True)
        
        if order:
            order.status = OrderStatusEnum.CANCELLED
            order.notes = f"Checkout error: {str(e)}"
            db.add(order)
            db.commit()
        
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred during checkout."
        )
