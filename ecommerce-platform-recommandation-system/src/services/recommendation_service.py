"""
Main recommendation service orchestrating all recommendation logic
"""

from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.repositories.user_repository import UserRepository
from src.repositories.product_repository import ProductRepository
from src.repositories.interaction_repository import InteractionRepository
from src.repositories.recommendation_repository import (
    RecommendationRepository,
    FeedbackRepository,
)
from src.integrations.milvus_client import milvus_client
from src.services.cache_service import cache_service
from src.ml.models.hybrid_model import hybrid_model
from src.ml.embeddings.product_embedder import product_embedder
from src.schemas.recommendation import (
    RecommendationItem,
    ProductMetadata,
    UserRecommendationResponse,
    SimilarProductResponse,
)
from src.core.config import settings
from src.core.logging import get_logger
from src.core.exceptions import UserNotFoundError, ProductNotFoundError

logger = get_logger(__name__)


class RecommendationService:
    """
    Main recommendation service.
    
    Orchestrates the recommendation flow:
    1. Check cache
    2. Load user data and interactions
    3. Generate recommendations using hybrid model
    4. Enrich with product metadata
    5. Cache and log results
    """
    
    def __init__(self, session: AsyncSession):
        self.session = session
        self.user_repo = UserRepository(session)
        self.product_repo = ProductRepository(session)
        self.interaction_repo = InteractionRepository(session)
        self.recommendation_repo = RecommendationRepository(session)
        self.feedback_repo = FeedbackRepository(session)
        self.cache = cache_service
        self.hybrid_model = hybrid_model
        self.milvus = milvus_client
    
    async def get_user_recommendations(
        self,
        user_id: str,
        limit: int = 10,
        context: str = "home",
        exclude: Optional[List[str]] = None,
        include_metadata: bool = True
    ) -> UserRecommendationResponse:
        """
        Get personalized recommendations for a user.
        
        Args:
            user_id: User identifier
            limit: Number of recommendations
            context: Context (home, cart, product_page)
            exclude: Product IDs to exclude
            include_metadata: Whether to include product metadata
        
        Returns:
            UserRecommendationResponse with recommendations
        """
        start_time = datetime.utcnow()
        
        # Check cache first
        cached = await self.cache.get_user_recommendations(user_id, context)
        if cached and not exclude:
            logger.debug("Cache hit for user recommendations", user_id=user_id)
            recommendations = cached.get("recommendations", [])[:limit]
            return UserRecommendationResponse(
                user_id=user_id,
                recommendations=[RecommendationItem(**r) for r in recommendations],
                model_version=cached.get("model_version"),
                algorithm="hybrid_cached"
            )
        
        # Get user
        user = await self.user_repo.get_by_external_id(user_id)
        if not user:
            # Create user if doesn't exist (cold start)
            user, created = await self.user_repo.get_or_create(user_id)
            if created:
                logger.info("Created new user", user_id=user_id)
        
        # Get user interactions
        interactions = await self.interaction_repo.get_user_interactions(
            user.id,
            limit=100
        )
        
        # Get interacted product IDs
        interacted_product_ids = await self.interaction_repo.get_user_interacted_products(
            user.id,
            limit=500
        )
        
        # Prepare interaction data with products
        interaction_data = []
        if interactions:
            product_ids = [i.product_id for i in interactions]
            products = await self.product_repo.get_by_ids(product_ids)
            products_map = {p.id: p for p in products}
            
            for interaction in interactions:
                product = products_map.get(interaction.product_id)
                if product:
                    # Get embedding from Milvus
                    embedding = await self.milvus.get_product_embedding(str(product.external_id))
                    
                    interaction_data.append({
                        "product": {
                            "id": str(product.external_id),
                            "name": product.name,
                            "category": product.category,
                            "embedding": embedding,
                            "created_at": product.created_at,
                        },
                        "weight": interaction.weight,
                        "type": interaction.interaction_type,
                    })
        
        # Get candidate products
        candidates = await self.product_repo.get_active_products(limit=1000)
        
        # Prepare candidate data with embeddings
        candidate_data = []
        exclude_set = set(exclude or [])
        exclude_set.update([str(pid) for pid in interacted_product_ids])
        
        for product in candidates:
            if str(product.external_id) in exclude_set:
                continue
            
            embedding = await self.milvus.get_product_embedding(str(product.external_id))
            
            candidate_data.append({
                "id": str(product.external_id),
                "name": product.name,
                "description": product.description,
                "category": product.category,
                "brand": product.brand,
                "price": float(product.price) if product.price else None,
                "embedding": embedding,
                "created_at": product.created_at,
            })
        
        # Generate recommendations
        recommendations = self.hybrid_model.recommend(
            user_id=user_id,
            user_interactions=interaction_data,
            candidate_products=candidate_data,
            top_k=limit,
            exclude_interacted=True,
            context={"page": context}
        )
        
        # Convert to response format
        recommendation_items = []
        for i, rec in enumerate(recommendations):
            item = RecommendationItem(
                product_id=rec["product_id"],
                score=round(rec["score"], 4),
                reason=rec.get("reason", "Recommended for you"),
                position=i + 1
            )
            
            if include_metadata and rec.get("metadata"):
                item.metadata = ProductMetadata(
                    name=rec["metadata"].get("name", ""),
                    price=rec["metadata"].get("price"),
                    category=rec["metadata"].get("category"),
                )
            
            recommendation_items.append(item)
        
        # Cache results
        cache_data = [
            {
                "product_id": r.product_id,
                "score": r.score,
                "reason": r.reason,
                "metadata": r.metadata.model_dump() if r.metadata else None,
            }
            for r in recommendation_items
        ]
        await self.cache.set_user_recommendations(
            user_id,
            context,
            cache_data,
            self.hybrid_model.version
        )
        
        # Log recommendation
        await self.recommendation_repo.log_recommendations(
            user_id=user.id,
            product_ids=[r.product_id for r in recommendation_items],
            scores=[r.score for r in recommendation_items],
            context=context,
            model_version=self.hybrid_model.version,
            algorithm="hybrid"
        )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        logger.info(
            "Generated user recommendations",
            user_id=user_id,
            count=len(recommendation_items),
            elapsed_ms=round(elapsed, 2)
        )
        
        return UserRecommendationResponse(
            user_id=user_id,
            recommendations=recommendation_items,
            model_version=self.hybrid_model.version,
            algorithm="hybrid"
        )
    
    async def get_similar_products(
        self,
        product_id: str,
        limit: int = 8,
        include_metadata: bool = True
    ) -> SimilarProductResponse:
        """
        Get products similar to a given product.
        
        Args:
            product_id: Product identifier
            limit: Number of similar products
            include_metadata: Whether to include product metadata
        
        Returns:
            SimilarProductResponse with similar products
        """
        # Check cache
        cached = await self.cache.get_similar_products(product_id)
        if cached:
            return SimilarProductResponse(
                product_id=product_id,
                similar_products=[
                    RecommendationItem(**p) for p in cached[:limit]
                ],
                algorithm="content_based_cached"
            )
        
        # Get product
        product = await self.product_repo.get_by_external_id(product_id)
        if not product:
            raise ProductNotFoundError(product_id)
        
        # Get product embedding
        embedding = await self.milvus.get_product_embedding(product_id)
        if not embedding:
            # Generate embedding
            embedding = product_embedder.encode_product(
                name=product.name,
                description=product.description,
                category=product.category,
                brand=product.brand
            )
        
        # Search similar in Milvus
        similar = await self.milvus.search_similar_products(
            embedding=embedding,
            limit=limit + 1,  # +1 to exclude self
            exclude_ids=[product_id]
        )
        
        # Build response
        similar_items = []
        for pid, score in similar[:limit]:
            similar_product = await self.product_repo.get_by_external_id(pid)
            
            item = RecommendationItem(
                product_id=pid,
                score=round(score, 4),
                reason="Similar product"
            )
            
            if include_metadata and similar_product:
                item.metadata = ProductMetadata(
                    name=similar_product.name,
                    price=float(similar_product.price) if similar_product.price else None,
                    category=similar_product.category,
                )
            
            similar_items.append(item)
        
        # Cache results
        cache_data = [
            {
                "product_id": r.product_id,
                "score": r.score,
                "reason": r.reason,
                "metadata": r.metadata.model_dump() if r.metadata else None,
            }
            for r in similar_items
        ]
        await self.cache.set_similar_products(product_id, cache_data)
        
        return SimilarProductResponse(
            product_id=product_id,
            similar_products=similar_items,
            algorithm="content_based"
        )
    
    async def log_feedback(
        self,
        user_id: str,
        product_id: str,
        feedback_type: str,
        recommendation_id: Optional[str] = None,
        rating: Optional[int] = None,
        context: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Log user feedback on a recommendation.
        
        Args:
            user_id: User identifier
            product_id: Product identifier
            feedback_type: Type of feedback (clicked, dismissed, purchased)
            recommendation_id: Optional recommendation ID
            rating: Optional rating 1-5
            context: Additional context
        
        Returns:
            Feedback ID
        """
        # Get or create user
        user, _ = await self.user_repo.get_or_create(user_id)
        
        # Get product
        product = await self.product_repo.get_by_external_id(product_id)
        if not product:
            raise ProductNotFoundError(product_id)
        
        # Parse recommendation ID
        rec_uuid = None
        if recommendation_id:
            try:
                rec_uuid = UUID(recommendation_id)
            except ValueError:
                pass
        
        # Log feedback
        feedback = await self.feedback_repo.log_feedback(
            user_id=user.id,
            product_id=product.id,
            feedback_type=feedback_type,
            recommendation_id=rec_uuid,
            rating=rating,
            position=context.get("position") if context else None,
            context=context
        )
        
        # Log positive feedback as interaction
        if feedback_type in ["clicked", "purchased"]:
            interaction_type = "click" if feedback_type == "clicked" else "purchase"
            await self.interaction_repo.log_interaction(
                user_id=user.id,
                product_id=product.id,
                interaction_type=interaction_type,
                extra_data={"from_recommendation": True}
            )
            
            # Invalidate user cache
            await self.cache.invalidate_user(user_id)
        
        logger.info(
            "Logged feedback",
            user_id=user_id,
            product_id=product_id,
            feedback_type=feedback_type
        )
        
        return str(feedback.id)


def get_recommendation_service(session: AsyncSession) -> RecommendationService:
    """Factory function for RecommendationService"""
    return RecommendationService(session)
