from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from ..database import get_db
from ..models import Payment, Transaction, Refund, PaymentStatus, TransactionType, TransactionStatus
from ..schemas import PaymentCreate, PaymentResponse, RefundCreate, RefundResponse
from ..services.gateway import gateway
from ..services.email import email_service

router = APIRouter(
    prefix="/payments",
    tags=["payments"]
)

@router.post("/", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
async def create_payment(payment_data: PaymentCreate, db: AsyncSession = Depends(get_db)):
    # 1. Create Payment Record
    new_payment = Payment(
        order_id=payment_data.order_id,
        user_id=payment_data.user_id,
        amount=payment_data.amount,
        currency=payment_data.currency,
        status=PaymentStatus.PENDING
    )
    db.add(new_payment)
    await db.commit()
    await db.refresh(new_payment)

    # 2. Process Charge via Gateway
    charge_result = await gateway.charge(
        amount=payment_data.amount,
        currency=payment_data.currency,
        payment_method_id=payment_data.payment_method_id
    )

    # 3. Log Transaction
    transaction = Transaction(
        payment_id=new_payment.id,
        gateway_transaction_id=charge_result.get("transaction_id"),
        type=TransactionType.CHARGE,
        amount=payment_data.amount,
        status=TransactionStatus.SUCCESS if charge_result["success"] else TransactionStatus.FAILURE,
        raw_response=str(charge_result)
    )
    db.add(transaction)

    # 4. Update Payment Status
    if charge_result["success"]:
        new_payment.status = PaymentStatus.COMPLETED
        # 5. Send Email Notification
        await email_service.send_payment_confirmation(
            email=payment_data.email,
            amount=payment_data.amount,
            currency=payment_data.currency,
            transaction_id=charge_result.get("transaction_id")
        )
    else:
        new_payment.status = PaymentStatus.FAILED

    await db.commit()
    await db.refresh(new_payment)

    if not charge_result["success"]:
        raise HTTPException(status_code=400, detail=f"Payment failed: {charge_result.get('error')}")

    return new_payment

@router.get("/user/{user_id}", response_model=List[PaymentResponse])
async def get_user_payments(user_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Payment).where(Payment.user_id == user_id).order_by(Payment.created_at.desc()))
    payments = result.scalars().all()
    return payments

@router.get("/{payment_id}", response_model=PaymentResponse)
async def get_payment(payment_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Payment).where(Payment.id == payment_id))
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

@router.post("/{payment_id}/refund", response_model=RefundResponse)
async def refund_payment(payment_id: int, refund_data: RefundCreate, db: AsyncSession = Depends(get_db)):
    # 1. Get Payment
    result = await db.execute(select(Payment).where(Payment.id == payment_id))
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    if payment.status != PaymentStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Cannot refund incomplete payment")

    # 2. Find successful charge transaction
    # In a real app, we'd look up the specific transaction to refund
    # For simplicity, we assume the last successful charge
    # (This logic would need to be more robust)
    
    # 3. Call Gateway Refund
    # Mocking getting the transaction ID
    transaction_id = "mock_txn_id" 
    
    refund_amount = refund_data.amount if refund_data.amount else payment.amount

    gateway_result = await gateway.refund(transaction_id, refund_amount)

    # 4. Record Refund
    new_refund = Refund(
        payment_id=payment.id,
        amount=refund_amount,
        reason=refund_data.reason,
        status="PROCESSED" if gateway_result["success"] else "FAILED"
    )
    db.add(new_refund)

    # 5. Update Payment Status if full refund
    if gateway_result["success"] and refund_amount >= payment.amount:
        payment.status = PaymentStatus.REFUNDED

    await db.commit()
    await db.refresh(new_refund)
    
    return new_refund
