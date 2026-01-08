"""
Product repository for database operations
"""

from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy import select, and_, or_, func
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.product import Product
from src.repositories.base import BaseRepository


class ProductRepository(BaseRepository[Product]):
    """Repository for Product model"""
    
    def __init__(self, session: AsyncSession):
        super().__init__(Product, session)
    
    async def get_by_ids(self, ids: List[UUID]) -> List[Product]:
        """Get multiple products by IDs"""
        if not ids:
            return []
        
        result = await self.session.execute(
            select(Product).where(Product.id.in_(ids))
        )
        return list(result.scalars().all())
    
    async def get_by_external_ids(self, external_ids: List[str]) -> List[Product]:
        """Get multiple products by external IDs"""
        if not external_ids:
            return []
        
        result = await self.session.execute(
            select(Product).where(Product.external_id.in_(external_ids))
        )
        return list(result.scalars().all())
    
    async def get_by_category(
        self,
        category: str,
        skip: int = 0,
        limit: int = 100
    ) -> List[Product]:
        """Get products by category"""
        result = await self.session.execute(
            select(Product)
            .where(
                and_(
                    Product.category == category,
                    Product.is_active == True
                )
            )
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def search(
        self,
        query: str,
        category: Optional[str] = None,
        limit: int = 50
    ) -> List[Product]:
        """Search products by name or description"""
        conditions = [
            or_(
                Product.name.ilike(f"%{query}%"),
                Product.description.ilike(f"%{query}%")
            ),
            Product.is_active == True
        ]
        
        if category:
            conditions.append(Product.category == category)
        
        result = await self.session.execute(
            select(Product)
            .where(and_(*conditions))
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def get_active_products(
        self,
        skip: int = 0,
        limit: int = 1000
    ) -> List[Product]:
        """Get all active products"""
        result = await self.session.execute(
            select(Product)
            .where(Product.is_active == True)
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def get_products_without_embeddings(
        self,
        limit: int = 100
    ) -> List[Product]:
        """Get products that don't have embeddings yet"""
        result = await self.session.execute(
            select(Product)
            .where(
                and_(
                    Product.embedding_id == None,
                    Product.is_active == True
                )
            )
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def update_embedding_id(
        self,
        product_id: UUID,
        embedding_id: int
    ) -> Optional[Product]:
        """Update product's embedding ID"""
        return await self.update(product_id, {"embedding_id": embedding_id})
    
    async def get_categories(self) -> List[str]:
        """Get all unique categories"""
        result = await self.session.execute(
            select(Product.category)
            .where(Product.category != None)
            .distinct()
        )
        return [row[0] for row in result.all() if row[0]]
    
    async def count_by_category(self) -> Dict[str, int]:
        """Get product count by category"""
        result = await self.session.execute(
            select(Product.category, func.count(Product.id))
            .where(Product.is_active == True)
            .group_by(Product.category)
        )
        return {row[0] or "uncategorized": row[1] for row in result.all()}
    
    async def get_or_create(
        self,
        external_id: str,
        defaults: Dict[str, Any]
    ) -> tuple[Product, bool]:
        """Get existing product or create new one"""
        existing = await self.get_by_external_id(external_id)
        if existing:
            return existing, False
        
        data = {"external_id": external_id, **defaults}
        new_product = await self.create(data)
        return new_product, True
