"""
User repository for database operations
"""

from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.user import User
from src.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    """Repository for User model"""
    
    def __init__(self, session: AsyncSession):
        super().__init__(User, session)
    
    async def get_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        result = await self.session.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()
    
    async def get_or_create(
        self,
        external_id: str,
        defaults: Optional[Dict[str, Any]] = None
    ) -> tuple[User, bool]:
        """Get existing user or create new one"""
        existing = await self.get_by_external_id(external_id)
        if existing:
            return existing, False
        
        data = {"external_id": external_id}
        if defaults:
            data.update(defaults)
        
        new_user = await self.create(data)
        return new_user, True
    
    async def update_preferences(
        self,
        user_id: UUID,
        preferences: Dict[str, Any]
    ) -> Optional[User]:
        """Update user preferences"""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        
        # Merge existing preferences with new ones
        merged = {**user.preferences, **preferences}
        return await self.update(user_id, {"preferences": merged})
    
    async def get_active_users(
        self,
        days: int = 30,
        limit: int = 1000
    ) -> List[User]:
        """Get recently active users"""
        from datetime import datetime, timedelta
        
        cutoff = datetime.utcnow() - timedelta(days=days)
        result = await self.session.execute(
            select(User)
            .where(User.updated_at >= cutoff)
            .limit(limit)
        )
        return list(result.scalars().all())
