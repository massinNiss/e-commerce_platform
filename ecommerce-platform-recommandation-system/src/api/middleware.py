"""
API middleware for logging, metrics, and error handling
"""

import time
from typing import Callable
from uuid import uuid4

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from prometheus_client import Counter, Histogram

from src.core.logging import get_logger
import structlog

logger = get_logger(__name__)

# Prometheus metrics
REQUEST_COUNT = Counter(
    "recommendation_requests_total",
    "Total number of requests",
    ["method", "endpoint", "status"]
)

REQUEST_LATENCY = Histogram(
    "recommendation_request_latency_seconds",
    "Request latency in seconds",
    ["method", "endpoint"]
)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Middleware for logging requests and responses"""
    
    async def dispatch(
        self,
        request: Request,
        call_next: Callable
    ) -> Response:
        # Generate request ID
        request_id = request.headers.get("X-Request-ID", str(uuid4()))
        
        # Bind request context
        structlog.contextvars.bind_contextvars(
            request_id=request_id,
            method=request.method,
            path=request.url.path,
        )
        
        start_time = time.time()
        
        try:
            response = await call_next(request)
            
            elapsed = time.time() - start_time
            
            logger.info(
                "Request completed",
                status_code=response.status_code,
                elapsed_ms=round(elapsed * 1000, 2),
            )
            
            # Add request ID to response headers
            response.headers["X-Request-ID"] = request_id
            
            return response
            
        except Exception as e:
            elapsed = time.time() - start_time
            logger.error(
                "Request failed",
                error=str(e),
                elapsed_ms=round(elapsed * 1000, 2),
            )
            raise
        finally:
            structlog.contextvars.unbind_contextvars(
                "request_id", "method", "path"
            )


class MetricsMiddleware(BaseHTTPMiddleware):
    """Middleware for Prometheus metrics"""
    
    async def dispatch(
        self,
        request: Request,
        call_next: Callable
    ) -> Response:
        # Skip metrics endpoint
        if request.url.path == "/metrics":
            return await call_next(request)
        
        start_time = time.time()
        
        response = await call_next(request)
        
        elapsed = time.time() - start_time
        
        # Record metrics
        endpoint = self._normalize_path(request.url.path)
        REQUEST_COUNT.labels(
            method=request.method,
            endpoint=endpoint,
            status=response.status_code
        ).inc()
        
        REQUEST_LATENCY.labels(
            method=request.method,
            endpoint=endpoint
        ).observe(elapsed)
        
        return response
    
    def _normalize_path(self, path: str) -> str:
        """Normalize path for metrics labels"""
        # Replace IDs with placeholders
        parts = path.split("/")
        normalized = []
        for part in parts:
            # Check if part looks like an ID (UUID or numeric)
            if part and (len(part) == 36 or part.isdigit()):
                normalized.append("{id}")
            else:
                normalized.append(part)
        return "/".join(normalized)
