"""
Admin API endpoints for ML model management
"""

from typing import Dict, Any
from fastapi import APIRouter, HTTPException

from src.core.logging import get_logger
from src.models.database import async_session_factory
from src.repositories.product_repository import ProductRepository
from src.repositories.interaction_repository import InteractionRepository
from src.ml.embeddings.product_embedder import product_embedder
from src.integrations.milvus_client import milvus_client
from src.ml.models.ncf_model import collaborative_model
from sqlalchemy import select
from src.models import Interaction, User, Product, INTERACTION_WEIGHTS

logger = get_logger(__name__)
router = APIRouter(prefix="/admin", tags=["Admin"])


@router.post("/generate-embeddings")
async def generate_embeddings() -> Dict[str, Any]:
    """
    Generate embeddings for all products and store in Milvus.
    This triggers the ML content-based filtering to work.
    """
    try:
        # Connect to Milvus
        await milvus_client.connect()
        
        async with async_session_factory() as session:
            repo = ProductRepository(session)
            products = await repo.get_active_products(limit=500)
            
            if not products:
                return {"status": "no_products", "message": "No products found in recommendation DB"}
            
            logger.info(f"Generating embeddings for {len(products)} products")
            
            # Generate embeddings in batches
            batch_size = 50
            total_processed = 0
            
            for i in range(0, len(products), batch_size):
                batch = products[i:i + batch_size]
                
                # Prepare product data for embedding
                product_data = [
                    {
                        "name": p.name or f"Product {p.external_id}",
                        "description": p.description or "",
                        "category": p.category or "",
                        "brand": getattr(p, 'brand', "") or "",
                    }
                    for p in batch
                ]
                
                # Generate embeddings using Sentence-BERT
                embeddings = product_embedder.encode_products_batch(product_data)
                
                # Store in Milvus
                product_ids = [str(p.external_id) for p in batch]
                categories = [p.category or "" for p in batch]
                
                await milvus_client.upsert_product_embeddings_batch(
                    product_ids=product_ids,
                    embeddings=embeddings,
                    categories=categories
                )
                
                # Update embedding_id in database
                for j, p in enumerate(batch):
                    await repo.update_embedding_id(p.id, total_processed + j + 1)
                
                total_processed += len(batch)
                logger.info(f"Processed {total_processed}/{len(products)} products")
            
            await session.commit()
            
            return {
                "status": "success",
                "processed": total_processed,
                "message": f"Generated embeddings for {total_processed} products"
            }
            
    except Exception as e:
        logger.error(f"Failed to generate embeddings: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/train-ncf-model")
async def train_ncf_model() -> Dict[str, Any]:
    """
    Train the Neural Collaborative Filtering model on interaction data.
    Uses proper interaction weights (view=1, click=1.5, cart=3, favorite=4, purchase=5).
    """
    try:
        async with async_session_factory() as session:
            # Get all interactions with users and products
            result = await session.execute(
                select(Interaction, User, Product)
                .join(User, Interaction.user_id == User.id)
                .join(Product, Interaction.product_id == Product.id)
            )
            interactions = result.all()
            
            if len(interactions) < 10:
                return {
                    "status": "insufficient_data",
                    "count": len(interactions),
                    "message": f"Need at least 10 interactions, found {len(interactions)}"
                }
            
            # Extract unique user and item IDs
            user_ids = list(set(str(i[1].external_id) for i in interactions))
            item_ids = list(set(str(i[2].external_id) for i in interactions))
            
            logger.info(f"Training NCF with {len(user_ids)} users, {len(item_ids)} items, {len(interactions)} interactions")
            
            # Build mappings (user_id -> index, item_id -> index)
            collaborative_model.build_mappings(user_ids, item_ids)
            
            # Initialize the NCF model
            collaborative_model.initialize_model(
                num_users=len(user_ids),
                num_items=len(item_ids),
                embedding_dim=32  # Smaller dim for faster training
            )
            
            # Prepare training data with proper weights
            import torch
            user_indices = []
            item_indices = []
            weights = []
            
            for interaction, user, product in interactions:
                user_idx = collaborative_model.user_to_idx.get(str(user.external_id))
                item_idx = collaborative_model.item_to_idx.get(str(product.external_id))
                
                if user_idx is not None and item_idx is not None:
                    user_indices.append(user_idx)
                    item_indices.append(item_idx)
                    # Use the weight from interaction (1-5 scale based on interaction type)
                    w = interaction.weight if interaction.weight else 1.0
                    # Normalize to 0-1 range for BCELoss (max weight is 5.0)
                    normalized_weight = max(0.0, min(1.0, w / 5.0))
                    weights.append(normalized_weight)
            
            if not user_indices:
                return {"status": "error", "message": "No valid training pairs"}
            
            # Create tensors
            user_tensor = torch.LongTensor(user_indices)
            item_tensor = torch.LongTensor(item_indices)
            # Labels are the normalized weights (higher weight = stronger preference)
            labels = torch.FloatTensor(weights)
            
            optimizer = torch.optim.Adam(collaborative_model.model.parameters(), lr=0.001)
            criterion = torch.nn.BCELoss()
            
            collaborative_model.model.train()
            epochs = 20  # More epochs for better training
            
            losses = []
            for epoch in range(epochs):
                optimizer.zero_grad()
                predictions = collaborative_model.model(user_tensor, item_tensor)
                loss = criterion(predictions, labels)
                loss.backward()
                optimizer.step()
                losses.append(loss.item())
                
                if epoch % 5 == 0:
                    logger.info(f"Epoch {epoch}: Loss = {loss.item():.4f}")
            
            # Save the trained model
            collaborative_model.save("/app/models/ncf_model.pt")
            
            # Mark as trained in memory
            collaborative_model._is_trained = True
            
            return {
                "status": "success",
                "users": len(user_ids),
                "items": len(item_ids),
                "interactions": len(interactions),
                "epochs": epochs,
                "final_loss": losses[-1] if losses else 0,
                "message": "NCF model trained successfully with weighted interactions"
            }
            
    except Exception as e:
        logger.error(f"Failed to train NCF model: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ml-status")
async def get_ml_status() -> Dict[str, Any]:
    """
    Get status of ML components (embeddings, NCF model).
    """
    status = {
        "milvus_connected": False,
        "product_embeddings": 0,
        "ncf_trained": False,
        "ncf_users": 0,
        "ncf_items": 0
    }
    
    try:
        # Check Milvus
        await milvus_client.connect()
        status["milvus_connected"] = milvus_client.is_connected()
        
        if status["milvus_connected"]:
            # get_collection_stats is synchronous
            stats = milvus_client.get_collection_stats()
            # Stats structure: {'product_embeddings': {'count': N}}
            prod_stats = stats.get("product_embeddings", {})
            status["product_embeddings"] = prod_stats.get("count", 0)
        
        # Check NCF model
        status["ncf_trained"] = collaborative_model.is_trained
        if status["ncf_trained"]:
            status["ncf_users"] = len(collaborative_model.user_to_idx)
            status["ncf_items"] = len(collaborative_model.item_to_idx)
            
    except Exception as e:
        logger.error(f"Error getting ML status: {e}")
        status["error"] = str(e)
    
    return status


@router.post("/sync-products")
async def sync_products_from_main_db() -> Dict[str, Any]:
    """
    Sync products from main product database to recommendation database.
    This ensures recommendation DB has all products with proper names and categories.
    """
    import httpx
    
    try:
        # 1. Fetch products from Product Service
        # Using Kubernetes service name: product-backend
        # Internal route is /products (based on product-service/server.js)
        product_service_url = "http://product-backend:5000/products"
        
        async with httpx.AsyncClient() as client:
            response = await client.get(product_service_url, timeout=10.0)
            if response.status_code != 200:
                raise HTTPException(status_code=502, detail=f"Failed to fetch products: {response.text}")
            
            # API returns {total, pages, currentPage, products: [...]} or just [...] depending on endpoint
            # checking productRoutes.js, getAllProducts returns { total, pages, currentPage, products } 
            # BUT let's be safe and check usage. 
            data = response.json()
            
            source_products = []
            if isinstance(data, list):
                source_products = data
            elif isinstance(data, dict) and "products" in data:
                source_products = data["products"]
            else:
                # Fallback or error
                logger.warning(f"Unexpected product structure: {type(data)}")
                pass
        
        if not source_products:
            return {"status": "success", "message": "No products to sync", "synced": 0}

        # 2. Sync to local database
        async with async_session_factory() as session:
            repo = ProductRepository(session)
            synced_count = 0
            updated_count = 0
            
            for src_p in source_products:
                ext_id = str(src_p.get("id"))
                
                # Check if exists
                existing = await repo.get_by_external_ids([ext_id])
                
                # Extract image (first one or None)
                images = src_p.get("images", [])
                image_url = images[0] if images and isinstance(images, list) else None
                if isinstance(images, str): # Handle string case if not parsed
                    image_url = images 

                product_data = {
                    "name": src_p.get("name"),
                    "description": src_p.get("description"),
                    "category": src_p.get("category"),
                    "price": float(src_p.get("price", 0)),
                    "is_active": True,
                    "external_id": ext_id
                }
                
                if existing:
                    # Update existing
                    await repo.update(existing[0].id, product_data)
                    updated_count += 1
                else:
                    # Create new
                    await repo.create(product_data)
                    synced_count += 1
            
            await session.commit()
            
            return {
                "status": "success",
                "message": f"Synced {synced_count} new products, updated {updated_count}",
                "synced_new": synced_count,
                "updated": updated_count
            }
            
    except Exception as e:
        logger.error(f"Sync failed: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
