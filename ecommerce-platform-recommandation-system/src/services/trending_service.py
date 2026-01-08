"""
Trending service for computing and serving trending products
"""

from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.repositories.interaction_repository import InteractionRepository
from src.repositories.product_repository import ProductRepository
from src.services.cache_service import cache_service
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class TrendingService:
    """Service for computing and serving trending products"""
    
    def __init__(self, session: AsyncSession):
        self.session = session
        self.interaction_repo = InteractionRepository(session)
        self.product_repo = ProductRepository(session)
        self.cache = cache_service
    
    def _parse_period(self, period: str) -> int:
        """Parse period string to hours"""
        period_map = {
            "1h": 1,
            "6h": 6,
            "12h": 12,
            "24h": 24,
            "7d": 168,
            "30d": 720,
        }
        return period_map.get(period, 24)
    
    async def get_trending(
        self,
        category: Optional[str] = None,
        period: str = "24h",
        limit: int = 20
    ) -> List[Dict[str, Any]]:
        """
        Get trending products.
        
        Args:
            category: Filter by category
            period: Time period (1h, 6h, 12h, 24h, 7d, 30d)
            limit: Number of results
        
        Returns:
            List of trending products with scores
        """
        # Try cache first
        cached = await self.cache.get_trending(category)
        if cached:
            # Need to fetch product details
            products = await self.product_repo.get_by_external_ids(cached[:limit])
            return [
                {
                    "product_id": str(p.external_id),
                    "trend_score": 1.0 - (i * 0.05),  # Approximate score
                    "interaction_count": 0,
                    "metadata": {
                        "name": p.name,
                        "price": float(p.price) if p.price else None,
                        "category": p.category,
                    }
                }
                for i, p in enumerate(products)
            ]
        
        # Compute trending
        hours = self._parse_period(period)
        trending_data = await self.interaction_repo.get_trending_products(
            hours=hours,
            limit=limit * 2,  # Get more to filter by category
            category=category
        )
        
        if not trending_data:
            return []
        
        # Get product details
        product_ids = [str(t[0]) for t in trending_data]
        
        # Convert UUIDs and fetch
        products_map = {}
        try:
            products = await self.product_repo.get_by_ids([t[0] for t in trending_data])
            products_map = {str(p.id): p for p in products}
        except Exception as e:
            logger.warning("Failed to fetch product details", error=str(e))
        
        # Build results
        results = []
        max_score = trending_data[0][2] if trending_data else 1.0
        
        for product_id, count, score in trending_data:
            product = products_map.get(str(product_id))
            
            # Filter by category if needed
            if category and product and product.category != category:
                continue
            
            normalized_score = score / max_score if max_score > 0 else 0
            
            result = {
                "product_id": str(product_id),
                "trend_score": round(normalized_score, 3),
                "interaction_count": count,
            }
            
            if product:
                result["metadata"] = {
                    "name": product.name,
                    "price": float(product.price) if product.price else None,
                    "category": product.category,
                }
            
            results.append(result)
            
            if len(results) >= limit:
                break
        
        # Cache results
        if results:
            await self.cache.set_trending(
                [r["product_id"] for r in results],
                category,
                ttl=3600 if period in ["1h", "6h"] else 7200
            )
        
        return results
    
    async def update_trending_cache(self) -> Dict[str, int]:
        """
        Update trending cache for all categories.
        
        Called periodically by background worker.
        
        Returns:
            Dict with categories and their product counts
        """
        results = {}
        
        # Global trending
        trending = await self.get_trending(category=None, period="24h", limit=100)
        results["global"] = len(trending)
        
        # Per-category trending
        categories = await self.product_repo.get_categories()
        for category in categories[:20]:  # Limit categories
            try:
                cat_trending = await self.get_trending(
                    category=category,
                    period="24h",
                    limit=50
                )
                results[category] = len(cat_trending)
            except Exception as e:
                logger.warning(
                    "Failed to update trending for category",
                    category=category,
                    error=str(e)
                )
        
        logger.info("Updated trending cache", results=results)
        return results


def get_trending_service(session: AsyncSession) -> TrendingService:
    """Factory function for TrendingService"""
    return TrendingService(session)
