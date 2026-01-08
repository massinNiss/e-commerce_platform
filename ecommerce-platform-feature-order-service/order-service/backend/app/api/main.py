from fastapi import APIRouter

from app.api.routes import orders, utils

api_router = APIRouter()

# Include route modules
api_router.include_router(orders.router, prefix="/orders", tags=["orders"])
api_router.include_router(utils.router, prefix="/utils", tags=["utils"])
