from fastapi import APIRouter

from app.models import HealthCheck

router = APIRouter()


@router.get("/health-check/", response_model=HealthCheck)
async def health_check() -> HealthCheck:
    """Health check endpoint"""
    return HealthCheck(
        status="healthy",
        service="order-service",
        version="1.0.0",
    )
