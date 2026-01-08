"""
Interaction repository for database operations
"""

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID
from datetime import datetime, timedelta

from sqlalchemy import select, and_, func, desc
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.interaction import Interaction, InteractionType, INTERACTION_WEIGHTS
from src.repositories.base import BaseRepository


class InteractionRepository(BaseRepository[Interaction]):
    """Repository for Interaction model"""
    
    def __init__(self, session: AsyncSession):
        super().__init__(Interaction, session)
    
    async def get_user_interactions(
        self,
        user_id: UUID,
        limit: int = 100,
        interaction_types: Optional[List[str]] = None
    ) -> List[Interaction]:
        """Get user's recent interactions"""
        conditions = [Interaction.user_id == user_id]
        
        if interaction_types:
            conditions.append(Interaction.interaction_type.in_(interaction_types))
        
        result = await self.session.execute(
            select(Interaction)
            .where(and_(*conditions))
            .order_by(desc(Interaction.created_at))
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def get_product_interactions(
        self,
        product_id: UUID,
        limit: int = 100,
        since: Optional[datetime] = None
    ) -> List[Interaction]:
        """Get interactions for a product"""
        conditions = [Interaction.product_id == product_id]
        
        if since:
            conditions.append(Interaction.created_at >= since)
        
        result = await self.session.execute(
            select(Interaction)
            .where(and_(*conditions))
            .order_by(desc(Interaction.created_at))
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def get_user_interacted_products(
        self,
        user_id: UUID,
        limit: int = 100
    ) -> List[UUID]:
        """Get product IDs the user has interacted with"""
        result = await self.session.execute(
            select(Interaction.product_id)
            .where(Interaction.user_id == user_id)
            .distinct()
            .limit(limit)
        )
        return [row[0] for row in result.all()]
    
    async def get_users_who_interacted_with_product(
        self,
        product_id: UUID,
        limit: int = 100
    ) -> List[UUID]:
        """Get user IDs who interacted with a product"""
        result = await self.session.execute(
            select(Interaction.user_id)
            .where(Interaction.product_id == product_id)
            .distinct()
            .limit(limit)
        )
        return [row[0] for row in result.all()]
    
    async def get_user_product_score(
        self,
        user_id: UUID,
        product_id: UUID
    ) -> float:
        """Calculate user's interaction score for a product"""
        result = await self.session.execute(
            select(Interaction)
            .where(
                and_(
                    Interaction.user_id == user_id,
                    Interaction.product_id == product_id
                )
            )
        )
        interactions = result.scalars().all()
        
        if not interactions:
            return 0.0
        
        total_score = sum(i.weight for i in interactions)
        return min(total_score, 10.0)  # Cap at 10
    
    async def get_user_item_matrix_data(
        self,
        min_interactions: int = 5,
        limit_users: int = 10000,
        limit_products: int = 10000
    ) -> List[Tuple[str, str, float]]:
        """Get data for user-item matrix (user_id, product_id, score)"""
        # Get users with enough interactions
        user_subq = (
            select(Interaction.user_id)
            .group_by(Interaction.user_id)
            .having(func.count(Interaction.id) >= min_interactions)
            .limit(limit_users)
            .subquery()
        )
        
        result = await self.session.execute(
            select(
                Interaction.user_id,
                Interaction.product_id,
                func.sum(Interaction.weight).label("score")
            )
            .where(Interaction.user_id.in_(select(user_subq.c.user_id)))
            .group_by(Interaction.user_id, Interaction.product_id)
        )
        
        return [
            (str(row[0]), str(row[1]), min(float(row[2]), 10.0))
            for row in result.all()
        ]
    
    async def get_trending_products(
        self,
        hours: int = 24,
        limit: int = 100,
        category: Optional[str] = None
    ) -> List[Tuple[UUID, int, float]]:
        """Get trending products based on recent interactions"""
        since = datetime.utcnow() - timedelta(hours=hours)
        
        query = (
            select(
                Interaction.product_id,
                func.count(Interaction.id).label("count"),
                func.sum(Interaction.weight).label("score")
            )
            .where(Interaction.created_at >= since)
            .group_by(Interaction.product_id)
            .order_by(desc("score"))
            .limit(limit)
        )
        
        result = await self.session.execute(query)
        return [
            (row[0], row[1], float(row[2]))
            for row in result.all()
        ]
    
    async def log_interaction(
        self,
        user_id: UUID,
        product_id: UUID,
        interaction_type: str,
        extra_data: Optional[Dict[str, Any]] = None,
        session_id: Optional[str] = None
    ) -> Interaction:
        """Log a new interaction"""
        weight = Interaction.get_weight_for_type(interaction_type)
        
        return await self.create({
            "user_id": user_id,
            "product_id": product_id,
            "interaction_type": interaction_type,
            "weight": weight,
            "extra_data": extra_data or {},
            "session_id": session_id,
        })
    
    async def get_interaction_stats(
        self,
        since: Optional[datetime] = None
    ) -> Dict[str, int]:
        """Get interaction statistics by type"""
        conditions = []
        if since:
            conditions.append(Interaction.created_at >= since)
        
        query = select(
            Interaction.interaction_type,
            func.count(Interaction.id)
        ).group_by(Interaction.interaction_type)
        
        if conditions:
            query = query.where(and_(*conditions))
        
        result = await self.session.execute(query)
        return {row[0]: row[1] for row in result.all()}
    
    async def get_co_interacted_products(
        self,
        product_id: UUID,
        limit: int = 50
    ) -> List[Tuple[UUID, int]]:
        """Get products that users also interacted with"""
        # Get users who interacted with this product
        users_subq = (
            select(Interaction.user_id)
            .where(Interaction.product_id == product_id)
            .distinct()
            .subquery()
        )
        
        # Get other products those users interacted with
        result = await self.session.execute(
            select(
                Interaction.product_id,
                func.count(Interaction.user_id.distinct()).label("user_count")
            )
            .where(
                and_(
                    Interaction.user_id.in_(select(users_subq.c.user_id)),
                    Interaction.product_id != product_id
                )
            )
            .group_by(Interaction.product_id)
            .order_by(desc("user_count"))
            .limit(limit)
        )
        
        return [(row[0], row[1]) for row in result.all()]
    
    async def get_total_count(self) -> int:
        """Get total count of all interactions for threshold checks."""
        result = await self.session.execute(
            select(func.count(Interaction.id))
        )
        return result.scalar() or 0
