"""
Custom exception classes for the recommendation service
"""

from typing import Any, Dict, Optional


class RecommendationServiceError(Exception):
    """Base exception for the recommendation service"""
    
    def __init__(
        self,
        message: str,
        code: str = "INTERNAL_ERROR",
        details: Optional[Dict[str, Any]] = None
    ):
        self.message = message
        self.code = code
        self.details = details or {}
        super().__init__(self.message)


class UserNotFoundError(RecommendationServiceError):
    """Raised when a user is not found"""
    
    def __init__(self, user_id: str):
        super().__init__(
            message=f"User with ID {user_id} not found",
            code="USER_NOT_FOUND",
            details={"user_id": user_id}
        )


class ProductNotFoundError(RecommendationServiceError):
    """Raised when a product is not found"""
    
    def __init__(self, product_id: str):
        super().__init__(
            message=f"Product with ID {product_id} not found",
            code="PRODUCT_NOT_FOUND",
            details={"product_id": product_id}
        )


class ModelNotFoundError(RecommendationServiceError):
    """Raised when an ML model is not found"""
    
    def __init__(self, model_name: str, version: Optional[str] = None):
        super().__init__(
            message=f"Model {model_name} (version: {version or 'latest'}) not found",
            code="MODEL_NOT_FOUND",
            details={"model_name": model_name, "version": version}
        )


class ModelLoadError(RecommendationServiceError):
    """Raised when an ML model fails to load"""
    
    def __init__(self, model_name: str, reason: str):
        super().__init__(
            message=f"Failed to load model {model_name}: {reason}",
            code="MODEL_LOAD_ERROR",
            details={"model_name": model_name, "reason": reason}
        )


class VectorSearchError(RecommendationServiceError):
    """Raised when vector search fails"""
    
    def __init__(self, reason: str):
        super().__init__(
            message=f"Vector search failed: {reason}",
            code="VECTOR_SEARCH_ERROR",
            details={"reason": reason}
        )


class CacheError(RecommendationServiceError):
    """Raised when cache operations fail"""
    
    def __init__(self, operation: str, reason: str):
        super().__init__(
            message=f"Cache {operation} failed: {reason}",
            code="CACHE_ERROR",
            details={"operation": operation, "reason": reason}
        )


class ExternalServiceError(RecommendationServiceError):
    """Raised when an external service call fails"""
    
    def __init__(self, service_name: str, reason: str):
        super().__init__(
            message=f"External service {service_name} failed: {reason}",
            code="EXTERNAL_SERVICE_ERROR",
            details={"service_name": service_name, "reason": reason}
        )


class ValidationError(RecommendationServiceError):
    """Raised when validation fails"""
    
    def __init__(self, field: str, reason: str):
        super().__init__(
            message=f"Validation failed for {field}: {reason}",
            code="VALIDATION_ERROR",
            details={"field": field, "reason": reason}
        )


class InsufficientDataError(RecommendationServiceError):
    """Raised when there's not enough data for recommendations"""
    
    def __init__(self, reason: str):
        super().__init__(
            message=f"Insufficient data for recommendations: {reason}",
            code="INSUFFICIENT_DATA",
            details={"reason": reason}
        )
