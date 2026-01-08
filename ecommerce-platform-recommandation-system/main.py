"""
Intelligent Recommendation System Microservice
Main application entry point
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import make_asgi_app

from src.core.config import settings
from src.core.logging import setup_logging
from src.api.v1.router import api_router
from src.api.middleware import RequestLoggingMiddleware, MetricsMiddleware
from src.models.database import init_db, close_db
from src.integrations.redis_client import redis_client
from src.integrations.milvus_client import milvus_client


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    setup_logging()
    await init_db()
    await redis_client.connect()
    await milvus_client.connect()
    
    yield
    
    # Shutdown
    await close_db()
    await redis_client.disconnect()
    await milvus_client.disconnect()


def create_application() -> FastAPI:
    """Create and configure the FastAPI application"""
    
    app = FastAPI(
        title=settings.APP_NAME,
        description="Intelligent Recommendation System for E-commerce",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan
    )
    
    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Custom middleware
    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(MetricsMiddleware)
    
    # Mount Prometheus metrics
    metrics_app = make_asgi_app()
    app.mount("/metrics", metrics_app)
    
    # Include API routes
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)
    
    # Health check endpoint
    @app.get("/health")
    async def health_check():
        return {
            "status": "healthy",
            "service": settings.APP_NAME,
            "version": "1.0.0"
        }
    
    @app.get("/ready")
    async def readiness_check():
        """Check if all dependencies are ready"""
        checks = {
            "database": await check_database(),
            "redis": await check_redis(),
            "milvus": await check_milvus()
        }
        all_ready = all(checks.values())
        return {
            "ready": all_ready,
            "checks": checks
        }
    
    return app


async def check_database() -> bool:
    """Check database connectivity"""
    try:
        from sqlalchemy import text
        from src.models.database import get_db
        async for db in get_db():
            await db.execute(text("SELECT 1"))
            return True
    except Exception:
        return False


async def check_redis() -> bool:
    """Check Redis connectivity"""
    try:
        return await redis_client.ping()
    except Exception:
        return False


async def check_milvus() -> bool:
    """Check Milvus connectivity"""
    try:
        return milvus_client.is_connected()
    except Exception:
        return False


app = create_application()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        workers=1 if settings.DEBUG else settings.WORKERS
    )
