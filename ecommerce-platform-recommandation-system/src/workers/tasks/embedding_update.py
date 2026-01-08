"""
Embedding update tasks
"""

from typing import Dict, Any, List

from src.workers.celery_app import celery_app
from src.core.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(name="src.workers.tasks.embedding_update.update_missing_embeddings")
def update_missing_embeddings(batch_size: int = 100) -> Dict[str, Any]:
    """
    Generate embeddings for products that don't have them.
    
    Runs periodically to process new products.
    """
    import asyncio
    from src.models.database import async_session_factory
    from src.repositories.product_repository import ProductRepository
    from src.ml.embeddings.product_embedder import product_embedder
    from src.integrations.milvus_client import milvus_client
    
    async def _update():
        async with async_session_factory() as session:
            repo = ProductRepository(session)
            
            # Get products without embeddings
            products = await repo.get_products_without_embeddings(limit=batch_size)
            
            if not products:
                return {"processed": 0}
            
            # Generate embeddings
            product_data = [
                {
                    "name": p.name,
                    "description": p.description,
                    "category": p.category,
                    "brand": p.brand,
                }
                for p in products
            ]
            
            embeddings = product_embedder.encode_products_batch(product_data)
            
            # Insert into Milvus
            processed = 0
            for product, embedding in zip(products, embeddings):
                embedding_id = await milvus_client.insert_product_embedding(
                    product_id=str(product.external_id),
                    embedding=embedding,
                    category=product.category or ""
                )
                
                if embedding_id > 0:
                    await repo.update_embedding_id(product.id, embedding_id)
                    processed += 1
            
            await session.commit()
            return {"processed": processed, "total": len(products)}
    
    try:
        result = asyncio.run(_update())
        logger.info("Updated missing embeddings", **result)
        return {"status": "success", **result}
    except Exception as e:
        logger.error("Failed to update embeddings", error=str(e))
        return {"status": "error", "error": str(e)}


@celery_app.task(name="src.workers.tasks.embedding_update.update_product_embedding")
def update_product_embedding(product_id: str) -> Dict[str, Any]:
    """
    Update embedding for a specific product.
    
    Called when a product is created or updated.
    """
    import asyncio
    from src.models.database import async_session_factory
    from src.repositories.product_repository import ProductRepository
    from src.ml.embeddings.product_embedder import product_embedder
    from src.integrations.milvus_client import milvus_client
    
    async def _update():
        async with async_session_factory() as session:
            repo = ProductRepository(session)
            
            product = await repo.get_by_external_id(product_id)
            if not product:
                return {"error": "Product not found"}
            
            # Generate embedding
            embedding = product_embedder.encode_product(
                name=product.name,
                description=product.description,
                category=product.category,
                brand=product.brand
            )
            
            # Update in Milvus
            success = await milvus_client.update_product_embedding(
                product_id=product_id,
                embedding=embedding,
                category=product.category or ""
            )
            
            return {"success": success}
    
    try:
        result = asyncio.run(_update())
        logger.info("Updated product embedding", product_id=product_id, **result)
        return {"status": "success", "product_id": product_id, **result}
    except Exception as e:
        logger.error("Failed to update product embedding", product_id=product_id, error=str(e))
        return {"status": "error", "error": str(e)}


@celery_app.task(name="src.workers.tasks.embedding_update.batch_update_embeddings")
def batch_update_embeddings(product_ids: List[str]) -> Dict[str, Any]:
    """
    Update embeddings for a batch of products.
    """
    results = {"success": 0, "failed": 0}
    
    for product_id in product_ids:
        try:
            result = update_product_embedding(product_id)
            if result.get("status") == "success":
                results["success"] += 1
            else:
                results["failed"] += 1
        except Exception:
            results["failed"] += 1
    
    return results
