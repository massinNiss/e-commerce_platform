"""
Redis client for caching and feature storage
"""

import json
from typing import Any, Dict, List, Optional
from datetime import timedelta

import redis.asyncio as redis
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class RedisClient:
    """Async Redis client wrapper"""
    
    def __init__(self):
        self._client: Optional[redis.Redis] = None
    
    async def connect(self) -> None:
        """Connect to Redis"""
        try:
            self._client = redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
            )
            await self._client.ping()
            logger.info("Connected to Redis", host=settings.REDIS_HOST)
        except Exception as e:
            logger.error("Failed to connect to Redis", error=str(e))
            raise
    
    async def disconnect(self) -> None:
        """Disconnect from Redis"""
        if self._client:
            await self._client.close()
            logger.info("Disconnected from Redis")
    
    async def ping(self) -> bool:
        """Check Redis connectivity"""
        try:
            if self._client:
                await self._client.ping()
                return True
            return False
        except Exception:
            return False
    
    @property
    def client(self) -> redis.Redis:
        if not self._client:
            raise RuntimeError("Redis client not connected")
        return self._client
    
    # Key generation helpers
    @staticmethod
    def user_rec_key(user_id: str, context: str = "home") -> str:
        return f"recommendations:user:{user_id}:{context}"
    
    @staticmethod
    def similar_products_key(product_id: str) -> str:
        return f"similar:product:{product_id}"
    
    @staticmethod
    def trending_key(category: Optional[str] = None) -> str:
        if category:
            return f"trending:category:{category}"
        return "trending:global"
    
    @staticmethod
    def user_features_key(user_id: str) -> str:
        return f"features:user:{user_id}"
    
    # Caching methods
    async def get_cached_recommendations(
        self,
        user_id: str,
        context: str = "home"
    ) -> Optional[Dict[str, Any]]:
        """Get cached recommendations for a user"""
        try:
            key = self.user_rec_key(user_id, context)
            data = await self.client.get(key)
            if data:
                return json.loads(data)
            return None
        except Exception as e:
            logger.warning("Failed to get cached recommendations", error=str(e))
            return None
    
    async def cache_recommendations(
        self,
        user_id: str,
        context: str,
        recommendations: Dict[str, Any],
        ttl: int = None
    ) -> None:
        """Cache recommendations for a user"""
        try:
            key = self.user_rec_key(user_id, context)
            ttl = ttl or settings.CACHE_TTL_SECONDS
            await self.client.setex(key, ttl, json.dumps(recommendations))
        except Exception as e:
            logger.warning("Failed to cache recommendations", error=str(e))
    
    async def get_similar_products(
        self,
        product_id: str
    ) -> Optional[List[Dict[str, Any]]]:
        """Get cached similar products"""
        try:
            key = self.similar_products_key(product_id)
            data = await self.client.get(key)
            if data:
                return json.loads(data)
            return None
        except Exception as e:
            logger.warning("Failed to get cached similar products", error=str(e))
            return None
    
    async def cache_similar_products(
        self,
        product_id: str,
        products: List[Dict[str, Any]],
        ttl: int = 86400  # 24 hours
    ) -> None:
        """Cache similar products"""
        try:
            key = self.similar_products_key(product_id)
            await self.client.setex(key, ttl, json.dumps(products))
        except Exception as e:
            logger.warning("Failed to cache similar products", error=str(e))
    
    async def get_trending(
        self,
        category: Optional[str] = None
    ) -> Optional[List[str]]:
        """Get trending product IDs"""
        try:
            key = self.trending_key(category)
            data = await self.client.lrange(key, 0, -1)
            return data if data else None
        except Exception as e:
            logger.warning("Failed to get trending", error=str(e))
            return None
    
    async def set_trending(
        self,
        product_ids: List[str],
        category: Optional[str] = None,
        ttl: int = 3600
    ) -> None:
        """Set trending products"""
        try:
            key = self.trending_key(category)
            pipe = self.client.pipeline()
            pipe.delete(key)
            if product_ids:
                pipe.rpush(key, *product_ids)
                pipe.expire(key, ttl)
            await pipe.execute()
        except Exception as e:
            logger.warning("Failed to set trending", error=str(e))
    
    async def get_user_features(self, user_id: str) -> Optional[Dict[str, Any]]:
        """Get cached user features"""
        try:
            key = self.user_features_key(user_id)
            data = await self.client.hgetall(key)
            return data if data else None
        except Exception as e:
            logger.warning("Failed to get user features", error=str(e))
            return None
    
    async def set_user_features(
        self,
        user_id: str,
        features: Dict[str, Any],
        ttl: int = 86400
    ) -> None:
        """Set user features"""
        try:
            key = self.user_features_key(user_id)
            pipe = self.client.pipeline()
            pipe.delete(key)
            # Convert all values to strings for hset
            str_features = {k: json.dumps(v) if not isinstance(v, str) else v 
                          for k, v in features.items()}
            pipe.hset(key, mapping=str_features)
            pipe.expire(key, ttl)
            await pipe.execute()
        except Exception as e:
            logger.warning("Failed to set user features", error=str(e))
    
    async def invalidate_user_cache(self, user_id: str) -> None:
        """Invalidate all cache entries for a user"""
        try:
            pattern = f"*:user:{user_id}*"
            async for key in self.client.scan_iter(match=pattern):
                await self.client.delete(key)
        except Exception as e:
            logger.warning("Failed to invalidate user cache", error=str(e))
    
    async def invalidate_product_cache(self, product_id: str) -> None:
        """Invalidate all cache entries for a product"""
        try:
            pattern = f"*:product:{product_id}*"
            async for key in self.client.scan_iter(match=pattern):
                await self.client.delete(key)
        except Exception as e:
            logger.warning("Failed to invalidate product cache", error=str(e))


# Singleton instance
redis_client = RedisClient()
