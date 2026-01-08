import uuid

from fastapi import HTTPException, status, Header
from sqlmodel import Session

from app.core.db import get_session
from app.models import Order


# Temporary: Mock user for testing (remove when integrating with Auth Service)
def get_mock_user_id(x_user_id: str = Header(None)) -> uuid.UUID:
    # DEBUG: Print header for verification
    if x_user_id:
        print(f"DEBUG: Endpoint called. X-User-ID Header: {x_user_id}", flush=True)
        try:
            return uuid.UUID(x_user_id)
        except ValueError:
            pass
    
    # Default mock user for testing
    return uuid.UUID("550e8400-e29b-41d4-a716-446655440001")
    """
    Returns the current user ID from the X-User-ID header (for testing).
    When integrated with Auth Service, this will be replaced with JWT verification.
    
    Note: These mock user IDs should match the frontend mock users:
    - 550e8400-e29b-41d4-a716-446655440001: John Doe
    - 550e8400-e29b-41d4-a716-446655440002: Jane Smith
    - 550e8400-e29b-41d4-a716-446655440003: Bob Wilson
    
    Args:
        x_user_id: User ID from X-User-ID header (for mock authentication)
    
    Returns:
        UUID of the current user
    """
    # Use header if provided, otherwise fall back to default user
    if x_user_id:
        try:
            return uuid.UUID(x_user_id)
        except ValueError:
            # Invalid UUID format, fall back to default
            pass
    
    # Default mock user for testing
    return uuid.UUID("550e8400-e29b-41d4-a716-446655440001")


async def verify_order_ownership(
    order_id: uuid.UUID,
    db: Session = None,
) -> Order:
    """
    Verify order exists (simplified for testing).
    
    In production with Auth Service:
    - Get JWT token from Authorization header
    - Verify token with Auth Service
    - Extract user_id from token
    - Verify order belongs to user
    """
    if db is None:
        from app.core.db import SessionLocal
        db = SessionLocal()
    
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )
    
    # For now, just check order exists (no user ownership check)
    # TODO: Add user_id verification when Auth Service is integrated
    
    return order
