"""
Event service for processing user interaction events
"""

from typing import Any, Dict, List, Optional
from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from src.repositories.user_repository import UserRepository
from src.repositories.product_repository import ProductRepository
from src.repositories.interaction_repository import InteractionRepository
from src.services.cache_service import cache_service
from src.schemas.event import UserEvent, EventsRequest, EventsResponse
from src.core.logging import get_logger

logger = get_logger(__name__)


class EventService:
    """Service for processing user interaction events"""
    
    def __init__(self, session: AsyncSession):
        self.session = session
        self.user_repo = UserRepository(session)
        self.product_repo = ProductRepository(session)
        self.interaction_repo = InteractionRepository(session)
        self.cache = cache_service
    
    async def process_events(
        self,
        events: List[UserEvent]
    ) -> EventsResponse:
        """
        Process a batch of user events.
        
        Args:
            events: List of user events
        
        Returns:
            EventsResponse with processing results
        """
        start_time = datetime.utcnow()
        batch_id = str(uuid4())
        
        accepted = 0
        rejected = 0
        users_to_invalidate = set()
        
        for event in events:
            try:
                # Get or create user
                user, _ = await self.user_repo.get_or_create(event.user_id)
                
                # Get product
                product = await self.product_repo.get_by_external_id(event.product_id)
                if not product:
                    # Create placeholder product if needed
                    product, _ = await self.product_repo.get_or_create(
                        event.product_id,
                        {"name": f"Product {event.product_id}"}
                    )
                
                # Log interaction
                event_extra_data = {}
                if event.metadata:
                    event_extra_data = {
                        "source": event.metadata.source,
                        "session_id": event.metadata.session_id,
                        "device": event.metadata.device,
                        "page": event.metadata.page,
                        "position": event.metadata.position,
                    }
                
                await self.interaction_repo.log_interaction(
                    user_id=user.id,
                    product_id=product.id,
                    interaction_type=event.event_type,
                    extra_data=event_extra_data,
                    session_id=event.metadata.session_id if event.metadata else None
                )
                
                accepted += 1
                users_to_invalidate.add(event.user_id)
                
            except Exception as e:
                logger.warning(
                    "Failed to process event",
                    user_id=event.user_id,
                    product_id=event.product_id,
                    error=str(e)
                )
                rejected += 1
        
        # Invalidate cache for affected users
        for user_id in users_to_invalidate:
            await self.cache.invalidate_user(user_id)
        
        # Check if we should trigger auto-training for NCF model
        await self._check_and_trigger_training()
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        
        logger.info(
            "Processed events batch",
            batch_id=batch_id,
            accepted=accepted,
            rejected=rejected,
            elapsed_ms=round(elapsed, 2)
        )
        
        return EventsResponse(
            events_accepted=accepted,
            events_rejected=rejected,
            batch_id=batch_id,
            processing_time_ms=round(elapsed, 2)
        )
    
    async def _check_and_trigger_training(self) -> None:
        """
        Check if NCF model should be trained based on interaction count.
        Triggers training when interactions reach threshold and model not trained.
        """
        try:
            from src.ml.models.ncf_model import collaborative_model
            
            # Skip if already trained
            if collaborative_model.is_trained:
                return
            
            # Get total interaction count
            total_interactions = await self.interaction_repo.get_total_count()
            
            # Training threshold: at least 50 interactions
            TRAINING_THRESHOLD = 50
            
            if total_interactions >= TRAINING_THRESHOLD:
                logger.info(
                    "Auto-training threshold reached",
                    total_interactions=total_interactions,
                    threshold=TRAINING_THRESHOLD
                )
                
                # Trigger training in background (non-blocking)
                import asyncio
                asyncio.create_task(self._train_ncf_model())
                
        except Exception as e:
            logger.warning("Failed to check training threshold", error=str(e))
    
    async def _train_ncf_model(self) -> None:
        """Train NCF model asynchronously."""
        try:
            import httpx
            async with httpx.AsyncClient() as client:
                # Call the admin training endpoint internally (internal route is /api/v1/admin/)
                response = await client.post(
                    "http://127.0.0.1:8000/api/v1/admin/train-ncf-model",
                    timeout=120.0
                )
                if response.status_code == 200:
                    logger.info("NCF model auto-training completed", result=response.json())
                else:
                    logger.warning("NCF model auto-training failed", status=response.status_code)
        except Exception as e:
            logger.error("NCF model auto-training error", error=str(e))
    
    async def process_single_event(
        self,
        event: UserEvent
    ) -> bool:
        """
        Process a single user event.
        
        Args:
            event: User event
        
        Returns:
            True if successful
        """
        result = await self.process_events([event])
        return result.events_accepted > 0


def get_event_service(session: AsyncSession) -> EventService:
    """Factory function for EventService"""
    return EventService(session)
