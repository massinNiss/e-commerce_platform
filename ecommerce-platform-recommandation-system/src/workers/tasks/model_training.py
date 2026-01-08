"""
Model training tasks
"""

from typing import Dict, Any
from datetime import datetime

from src.workers.celery_app import celery_app
from src.core.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(
    name="src.workers.tasks.model_training.retrain_content_based_model",
    time_limit=7200  # 2 hours
)
def retrain_content_based_model() -> Dict[str, Any]:
    """
    Retrain the content-based model.
    
    Updates product embeddings and reindexes in Milvus.
    """
    import asyncio
    from src.models.database import async_session_factory
    from src.repositories.product_repository import ProductRepository
    from src.ml.embeddings.product_embedder import product_embedder
    from src.integrations.milvus_client import milvus_client
    
    async def _retrain():
        start_time = datetime.utcnow()
        
        async with async_session_factory() as session:
            repo = ProductRepository(session)
            
            # Get all active products
            products = await repo.get_active_products(limit=100000)
            
            if not products:
                return {"status": "no_products"}
            
            # Generate embeddings in batches
            batch_size = 100
            total_updated = 0
            
            for i in range(0, len(products), batch_size):
                batch = products[i:i+batch_size]
                
                product_data = [
                    {
                        "name": p.name,
                        "description": p.description,
                        "category": p.category,
                        "brand": p.brand,
                    }
                    for p in batch
                ]
                
                embeddings = product_embedder.encode_products_batch(product_data)
                
                # Update in Milvus
                for product, embedding in zip(batch, embeddings):
                    await milvus_client.update_product_embedding(
                        product_id=str(product.external_id),
                        embedding=embedding,
                        category=product.category or ""
                    )
                    total_updated += 1
            
            elapsed = (datetime.utcnow() - start_time).total_seconds()
            
            return {
                "total_products": len(products),
                "updated": total_updated,
                "elapsed_seconds": round(elapsed, 2)
            }
    
    try:
        result = asyncio.run(_retrain())
        logger.info("Retrained content-based model", **result)
        return {"status": "success", **result}
    except Exception as e:
        logger.error("Failed to retrain content-based model", error=str(e))
        return {"status": "error", "error": str(e)}


@celery_app.task(
    name="src.workers.tasks.model_training.retrain_collaborative_model",
    time_limit=14400  # 4 hours
)
def retrain_collaborative_model() -> Dict[str, Any]:
    """
    Retrain the collaborative filtering model (NCF).
    
    Trains on user-item interaction matrix.
    """
    import asyncio
    import torch
    from torch.utils.data import DataLoader, TensorDataset
    from src.models.database import async_session_factory
    from src.repositories.interaction_repository import InteractionRepository
    from src.ml.models.ncf_model import collaborative_model, NCFModel
    from src.integrations.s3_client import s3_client
    
    async def _get_training_data():
        async with async_session_factory() as session:
            repo = InteractionRepository(session)
            return await repo.get_user_item_matrix_data(
                min_interactions=5,
                limit_users=50000,
                limit_products=50000
            )
    
    try:
        start_time = datetime.utcnow()
        
        # Get training data
        data = asyncio.run(_get_training_data())
        
        if len(data) < 1000:
            logger.warning("Not enough data for collaborative model training")
            return {"status": "insufficient_data", "interactions": len(data)}
        
        # Build mappings
        user_ids = list(set(d[0] for d in data))
        item_ids = list(set(d[1] for d in data))
        
        collaborative_model.build_mappings(user_ids, item_ids)
        collaborative_model.initialize_model(
            num_users=len(user_ids),
            num_items=len(item_ids),
            embedding_dim=64
        )
        
        # Prepare training data
        user_indices = [collaborative_model.user_to_idx[d[0]] for d in data]
        item_indices = [collaborative_model.item_to_idx[d[1]] for d in data]
        scores = [min(d[2] / 10.0, 1.0) for d in data]  # Normalize to [0, 1]
        
        dataset = TensorDataset(
            torch.LongTensor(user_indices),
            torch.LongTensor(item_indices),
            torch.FloatTensor(scores)
        )
        dataloader = DataLoader(dataset, batch_size=1024, shuffle=True)
        
        # Training
        model = collaborative_model.model
        optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
        criterion = torch.nn.BCELoss()
        
        epochs = 10
        for epoch in range(epochs):
            model.train()
            total_loss = 0
            
            for batch in dataloader:
                user_batch, item_batch, score_batch = batch
                
                optimizer.zero_grad()
                predictions = model(user_batch, item_batch)
                loss = criterion(predictions, score_batch)
                loss.backward()
                optimizer.step()
                
                total_loss += loss.item()
            
            avg_loss = total_loss / len(dataloader)
            logger.info(f"Epoch {epoch+1}/{epochs}, Loss: {avg_loss:.4f}")
        
        model.eval()
        collaborative_model._is_trained = True
        
        # Save model
        version = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        model_path = f"/tmp/ncf_model_{version}.pt"
        collaborative_model.save(model_path)
        
        # Upload to S3
        with open(model_path, "rb") as f:
            model_data = f.read()
        
        s3_client.upload_model(
            model_name="collaborative_filtering",
            version=version,
            model_data=model_data,
            metadata={
                "num_users": str(len(user_ids)),
                "num_items": str(len(item_ids)),
                "interactions": str(len(data)),
                "epochs": str(epochs),
            }
        )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds()
        
        result = {
            "num_users": len(user_ids),
            "num_items": len(item_ids),
            "interactions": len(data),
            "epochs": epochs,
            "version": version,
            "elapsed_seconds": round(elapsed, 2)
        }
        
        logger.info("Retrained collaborative model", **result)
        return {"status": "success", **result}
        
    except Exception as e:
        logger.error("Failed to retrain collaborative model", error=str(e))
        return {"status": "error", "error": str(e)}


@celery_app.task(name="src.workers.tasks.model_training.evaluate_models")
def evaluate_models() -> Dict[str, Any]:
    """
    Evaluate current models using held-out test data.
    
    Computes MAP@K, Recall@K, NDCG@K metrics.
    """
    # TODO: Implement evaluation pipeline
    logger.info("Model evaluation not yet implemented")
    return {"status": "not_implemented"}
