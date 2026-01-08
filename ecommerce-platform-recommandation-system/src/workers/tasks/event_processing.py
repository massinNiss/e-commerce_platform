"""
Event processing tasks
"""

from datetime import datetime, timedelta
from typing import Dict, Any

from src.workers.celery_app import celery_app
from src.core.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(name="src.workers.tasks.event_processing.update_trending_cache")
def update_trending_cache() -> Dict[str, Any]:
    """
    Update trending products cache.
    
    Runs periodically to refresh trending products for all categories.
    """
    import asyncio
    from src.models.database import async_session_factory
    from src.services.trending_service import TrendingService
    
    async def _update():
        async with async_session_factory() as session:
            service = TrendingService(session)
            result = await service.update_trending_cache()
            await session.commit()
            return result
    
    try:
        result = asyncio.run(_update())
        logger.info("Updated trending cache", result=result)
        return {"status": "success", "categories": result}
    except Exception as e:
        logger.error("Failed to update trending cache", error=str(e))
        return {"status": "error", "error": str(e)}


@celery_app.task(name="src.workers.tasks.event_processing.update_popularity_scores")
def update_popularity_scores() -> Dict[str, Any]:
    """
    Update product popularity scores.
    
    Computes interaction counts for all products and updates the hybrid model.
    """
    import asyncio
    from src.models.database import async_session_factory
    from src.repositories.interaction_repository import InteractionRepository
    from src.ml.models.hybrid_model import hybrid_model
    
    async def _update():
        async with async_session_factory() as session:
            repo = InteractionRepository(session)
            
            # Get interaction counts by product
            since = datetime.utcnow() - timedelta(days=30)
            stats = await repo.get_interaction_stats(since=since)
            
            # Get trending for popularity
            trending = await repo.get_trending_products(hours=168, limit=10000)
            
            product_counts = {str(t[0]): t[1] for t in trending}
            
            return product_counts
    
    try:
        product_counts = asyncio.run(_update())
        
        # Update hybrid model
        hybrid_model.update_popularity_scores(product_counts)
        
        logger.info(
            "Updated popularity scores",
            num_products=len(product_counts)
        )
        return {"status": "success", "num_products": len(product_counts)}
    except Exception as e:
        logger.error("Failed to update popularity scores", error=str(e))
        return {"status": "error", "error": str(e)}


@celery_app.task(name="src.workers.tasks.event_processing.process_event_batch")
def process_event_batch(events: list) -> Dict[str, Any]:
    """
    Process a batch of events asynchronously.
    
    Used for high-throughput event ingestion.
    """
    import asyncio
    from src.models.database import async_session_factory
    from src.services.event_service import EventService
    from src.schemas.event import UserEvent
    
    async def _process():
        async with async_session_factory() as session:
            service = EventService(session)
            
            # Convert to UserEvent objects
            user_events = [UserEvent(**e) for e in events]
            
            result = await service.process_events(user_events)
            await session.commit()
            return result
    
    try:
        result = asyncio.run(_process())
        return {
            "status": "success",
            "accepted": result.events_accepted,
            "rejected": result.events_rejected
        }
    except Exception as e:
        logger.error("Failed to process event batch", error=str(e))
        return {"status": "error", "error": str(e)}
