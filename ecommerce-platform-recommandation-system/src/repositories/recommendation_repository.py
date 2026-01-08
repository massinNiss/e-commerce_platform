"""
Recommendation repository for database operations
"""

from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy import select, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.feedback import RecommendationHistory, Feedback, MLModel
from src.repositories.base import BaseRepository


class RecommendationRepository(BaseRepository[RecommendationHistory]):
    """Repository for RecommendationHistory model"""
    
    def __init__(self, session: AsyncSession):
        super().__init__(RecommendationHistory, session)
    
    async def get_user_history(
        self,
        user_id: UUID,
        limit: int = 10,
        context: Optional[str] = None
    ) -> List[RecommendationHistory]:
        """Get recommendation history for a user"""
        conditions = [RecommendationHistory.user_id == user_id]
        
        if context:
            conditions.append(RecommendationHistory.context == context)
        
        result = await self.session.execute(
            select(RecommendationHistory)
            .where(and_(*conditions))
            .order_by(desc(RecommendationHistory.created_at))
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def log_recommendations(
        self,
        user_id: UUID,
        product_ids: List[str],
        scores: List[float],
        context: str = "home",
        model_version: Optional[str] = None,
        algorithm: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> RecommendationHistory:
        """Log a recommendation result"""
        return await self.create({
            "user_id": user_id,
            "product_ids": product_ids,
            "scores": scores,
            "context": context,
            "model_version": model_version,
            "algorithm": algorithm,
            "metadata": metadata or {},
        })


class FeedbackRepository(BaseRepository[Feedback]):
    """Repository for Feedback model"""
    
    def __init__(self, session: AsyncSession):
        super().__init__(Feedback, session)
    
    async def log_feedback(
        self,
        user_id: UUID,
        product_id: UUID,
        feedback_type: str,
        recommendation_id: Optional[UUID] = None,
        rating: Optional[int] = None,
        position: Optional[int] = None,
        context: Optional[Dict[str, Any]] = None
    ) -> Feedback:
        """Log user feedback"""
        return await self.create({
            "user_id": user_id,
            "product_id": product_id,
            "feedback_type": feedback_type,
            "recommendation_id": recommendation_id,
            "rating": rating,
            "position": position,
            "context": context or {},
        })
    
    async def get_user_feedback(
        self,
        user_id: UUID,
        limit: int = 100
    ) -> List[Feedback]:
        """Get feedback from a user"""
        result = await self.session.execute(
            select(Feedback)
            .where(Feedback.user_id == user_id)
            .order_by(desc(Feedback.created_at))
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def get_recommendation_feedback(
        self,
        recommendation_id: UUID
    ) -> List[Feedback]:
        """Get all feedback for a recommendation"""
        result = await self.session.execute(
            select(Feedback)
            .where(Feedback.recommendation_id == recommendation_id)
        )
        return list(result.scalars().all())


class MLModelRepository(BaseRepository[MLModel]):
    """Repository for MLModel model"""
    
    def __init__(self, session: AsyncSession):
        super().__init__(MLModel, session)
    
    async def get_active_model(
        self,
        name: str
    ) -> Optional[MLModel]:
        """Get the currently active model by name"""
        result = await self.session.execute(
            select(MLModel)
            .where(
                and_(
                    MLModel.name == name,
                    MLModel.is_active == True
                )
            )
        )
        return result.scalar_one_or_none()
    
    async def get_model_versions(
        self,
        name: str
    ) -> List[MLModel]:
        """Get all versions of a model"""
        result = await self.session.execute(
            select(MLModel)
            .where(MLModel.name == name)
            .order_by(desc(MLModel.created_at))
        )
        return list(result.scalars().all())
    
    async def activate_model(
        self,
        model_id: UUID
    ) -> Optional[MLModel]:
        """Activate a model (and deactivate others of same name)"""
        model = await self.get_by_id(model_id)
        if not model:
            return None
        
        # Deactivate other versions
        await self.session.execute(
            MLModel.__table__.update()
            .where(
                and_(
                    MLModel.name == model.name,
                    MLModel.id != model_id
                )
            )
            .values(is_active=False)
        )
        
        # Activate this one
        return await self.update(model_id, {"is_active": True})
    
    async def register_model(
        self,
        name: str,
        version: str,
        model_type: str,
        artifact_path: str,
        metrics: Optional[Dict[str, Any]] = None,
        hyperparameters: Optional[Dict[str, Any]] = None,
        activate: bool = False
    ) -> MLModel:
        """Register a new model version"""
        model = await self.create({
            "name": name,
            "version": version,
            "model_type": model_type,
            "artifact_path": artifact_path,
            "metrics": metrics or {},
            "hyperparameters": hyperparameters or {},
            "is_active": False,
        })
        
        if activate:
            await self.activate_model(model.id)
            model.is_active = True
        
        return model
