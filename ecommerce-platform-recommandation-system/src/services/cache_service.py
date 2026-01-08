"""
Cache service for recommendation caching
"""

from typing import Any, Dict, List, Optional
import json

from src.integrations.redis_client import redis_client
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class CacheService:
    """Service for caching recommendations and features"""
    
    def __init__(self):
        self.redis = redis_client
        self.default_ttl = settings.CACHE_TTL_SECONDS
    
    async def get_user_recommendations(
        self,
        user_id: str,
        context: str = "home"
    ) -> Optional[Dict[str, Any]]:
        """Get cached user recommendations"""
        return await self.redis.get_cached_recommendations(user_id, context)
    
    async def set_user_recommendations(
        self,
        user_id: str,
        context: str,
        recommendations: List[Dict[str, Any]],
        model_version: str,
        ttl: Optional[int] = None
    ) -> None:
        """Cache user recommendations"""
        data = {
            "recommendations": recommendations,
            "model_version": model_version,
            "cached": True
        }
        await self.redis.cache_recommendations(
            user_id,
            context,
            data,
            ttl or self.default_ttl
        )
    
    async def get_similar_products(
        self,
        product_id: str
    ) -> Optional[List[Dict[str, Any]]]:
        """Get cached similar products"""
        return await self.redis.get_similar_products(product_id)
    
    async def set_similar_products(
        self,
        product_id: str,
        products: List[Dict[str, Any]],
        ttl: int = 86400
    ) -> None:
        """Cache similar products"""
        await self.redis.cache_similar_products(product_id, products, ttl)
    
    async def get_trending(
        self,
        category: Optional[str] = None
    ) -> Optional[List[str]]:
        """Get cached trending product IDs"""
        return await self.redis.get_trending(category)
    
    async def set_trending(
        self,
        product_ids: List[str],
        category: Optional[str] = None,
        ttl: int = 3600
    ) -> None:
        """Cache trending products"""
        await self.redis.set_trending(product_ids, category, ttl)
    
    async def invalidate_user(self, user_id: str) -> None:
        """Invalidate all cache for a user"""
        await self.redis.invalidate_user_cache(user_id)
        logger.info("Invalidated user cache", user_id=user_id)
    
    async def invalidate_product(self, product_id: str) -> None:
        """Invalidate all cache for a product"""
        await self.redis.invalidate_product_cache(product_id)
        logger.info("Invalidated product cache", product_id=product_id)


# Global instance
cache_service = CacheService()
