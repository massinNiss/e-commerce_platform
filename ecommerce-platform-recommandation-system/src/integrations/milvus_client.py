"""
Milvus client for vector similarity search
"""

from typing import Any, Dict, List, Optional, Tuple
import numpy as np

from pymilvus import (
    connections,
    Collection,
    CollectionSchema,
    FieldSchema,
    DataType,
    utility,
)
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class MilvusClient:
    """Milvus client wrapper for vector operations"""
    
    PRODUCT_COLLECTION = "product_embeddings"
    USER_COLLECTION = "user_embeddings"
    
    def __init__(self):
        self._connected = False
        self._product_collection: Optional[Collection] = None
        self._user_collection: Optional[Collection] = None
    
    async def connect(self) -> None:
        """Connect to Milvus"""
        try:
            connections.connect(
                alias="default",
                host=settings.MILVUS_HOST,
                port=settings.MILVUS_PORT,
            )
            self._connected = True
            logger.info("Connected to Milvus", host=settings.MILVUS_HOST)
            
            # Initialize collections
            await self._init_collections()
        except Exception as e:
            logger.error("Failed to connect to Milvus", error=str(e))
            # Don't raise - allow service to start without Milvus
            self._connected = False
    
    async def disconnect(self) -> None:
        """Disconnect from Milvus"""
        try:
            connections.disconnect("default")
            self._connected = False
            logger.info("Disconnected from Milvus")
        except Exception as e:
            logger.warning("Error disconnecting from Milvus", error=str(e))
    
    def is_connected(self) -> bool:
        """Check if connected to Milvus"""
        return self._connected
    
    async def _init_collections(self) -> None:
        """Initialize Milvus collections"""
        # Product embeddings collection
        if not utility.has_collection(self.PRODUCT_COLLECTION):
            await self._create_product_collection()
        else:
            self._product_collection = Collection(self.PRODUCT_COLLECTION)
            self._product_collection.load()
        
        # User embeddings collection
        if not utility.has_collection(self.USER_COLLECTION):
            await self._create_user_collection()
        else:
            self._user_collection = Collection(self.USER_COLLECTION)
            self._user_collection.load()
    
    async def _create_product_collection(self) -> None:
        """Create product embeddings collection"""
        fields = [
            FieldSchema(name="id", dtype=DataType.INT64, is_primary=True, auto_id=True),
            FieldSchema(name="product_id", dtype=DataType.VARCHAR, max_length=100),
            FieldSchema(name="embedding", dtype=DataType.FLOAT_VECTOR, dim=settings.EMBEDDING_DIMENSION),
            FieldSchema(name="category", dtype=DataType.VARCHAR, max_length=100),
        ]
        schema = CollectionSchema(fields=fields, description="Product embeddings")
        self._product_collection = Collection(name=self.PRODUCT_COLLECTION, schema=schema)
        
        # Create index
        index_params = {
            "index_type": "IVF_FLAT",
            "metric_type": "COSINE",
            "params": {"nlist": 1024}
        }
        self._product_collection.create_index(field_name="embedding", index_params=index_params)
        self._product_collection.load()
        logger.info("Created product embeddings collection")
    
    async def _create_user_collection(self) -> None:
        """Create user embeddings collection"""
        fields = [
            FieldSchema(name="id", dtype=DataType.INT64, is_primary=True, auto_id=True),
            FieldSchema(name="user_id", dtype=DataType.VARCHAR, max_length=100),
            FieldSchema(name="embedding", dtype=DataType.FLOAT_VECTOR, dim=128),
            FieldSchema(name="updated_at", dtype=DataType.INT64),
        ]
        schema = CollectionSchema(fields=fields, description="User embeddings")
        self._user_collection = Collection(name=self.USER_COLLECTION, schema=schema)
        
        # Create index
        index_params = {
            "index_type": "IVF_FLAT",
            "metric_type": "COSINE",
            "params": {"nlist": 256}
        }
        self._user_collection.create_index(field_name="embedding", index_params=index_params)
        self._user_collection.load()
        logger.info("Created user embeddings collection")
    
    async def insert_product_embedding(
        self,
        product_id: str,
        embedding: List[float],
        category: str = ""
    ) -> int:
        """Insert a product embedding"""
        if not self._connected or not self._product_collection:
            logger.warning("Milvus not connected, skipping insert")
            return -1
        
        try:
            data = [
                [product_id],
                [embedding],
                [category],
            ]
            result = self._product_collection.insert(data)
            return result.primary_keys[0]
        except Exception as e:
            logger.error("Failed to insert product embedding", error=str(e))
            return -1
    
    async def insert_product_embeddings_batch(
        self,
        product_ids: List[str],
        embeddings: List[List[float]],
        categories: List[str]
    ) -> List[int]:
        """Insert multiple product embeddings"""
        if not self._connected or not self._product_collection:
            logger.warning("Milvus not connected, skipping batch insert")
            return []
        
        try:
            data = [
                product_ids,
                embeddings,
                categories,
            ]
            result = self._product_collection.insert(data)
            return list(result.primary_keys)
        except Exception as e:
            logger.error("Failed to insert product embeddings batch", error=str(e))
            return []
    
    async def upsert_product_embeddings_batch(
        self,
        product_ids: List[str],
        embeddings: List[List[float]],
        categories: List[str]
    ) -> List[int]:
        """
        Upsert multiple product embeddings (delete existing + insert new).
        This prevents duplicate embeddings for the same product.
        """
        if not self._connected or not self._product_collection:
            logger.warning("Milvus not connected, skipping batch upsert")
            return []
        
        try:
            # Delete existing embeddings for these product IDs
            if product_ids:
                # Build expression for batch delete
                ids_str = ", ".join([f'"{pid}"' for pid in product_ids])
                delete_expr = f"product_id in [{ids_str}]"
                self._product_collection.delete(expr=delete_expr)
                logger.debug(f"Deleted existing embeddings for {len(product_ids)} products")
            
            # Insert new embeddings
            data = [
                product_ids,
                embeddings,
                categories,
            ]
            result = self._product_collection.insert(data)
            logger.debug(f"Inserted {len(product_ids)} new embeddings")
            return list(result.primary_keys)
        except Exception as e:
            logger.error("Failed to upsert product embeddings batch", error=str(e))
            return []
    
    async def search_similar_products(
        self,
        embedding: List[float],
        limit: int = 10,
        category_filter: Optional[str] = None,
        exclude_ids: Optional[List[str]] = None
    ) -> List[Tuple[str, float]]:
        """Search for similar products by embedding"""
        if not self._connected or not self._product_collection:
            logger.warning("Milvus not connected, returning empty results")
            return []
        
        try:
            search_params = {
                "metric_type": "COSINE",
                "params": {"nprobe": 10}
            }
            
            # Build expression for filtering
            expr = None
            if exclude_ids:
                exclude_expr = f"product_id not in {exclude_ids}"
                expr = exclude_expr
            if category_filter:
                cat_expr = f'category == "{category_filter}"'
                expr = f"{expr} and {cat_expr}" if expr else cat_expr
            
            results = self._product_collection.search(
                data=[embedding],
                anns_field="embedding",
                param=search_params,
                limit=limit,
                expr=expr,
                output_fields=["product_id"]
            )
            
            similar_products = []
            for hits in results:
                for hit in hits:
                    product_id = hit.entity.get("product_id")
                    score = hit.score  # Cosine similarity
                    similar_products.append((product_id, score))
            
            return similar_products
        except Exception as e:
            logger.error("Failed to search similar products", error=str(e))
            return []
    
    async def get_product_embedding(self, product_id: str) -> Optional[List[float]]:
        """Get embedding for a specific product"""
        if not self._connected or not self._product_collection:
            return None
        
        try:
            results = self._product_collection.query(
                expr=f'product_id == "{product_id}"',
                output_fields=["embedding"]
            )
            if results:
                return results[0]["embedding"]
            return None
        except Exception as e:
            logger.error("Failed to get product embedding", error=str(e))
            return None
    
    async def update_product_embedding(
        self,
        product_id: str,
        embedding: List[float],
        category: str = ""
    ) -> bool:
        """Update a product embedding (delete + insert)"""
        if not self._connected or not self._product_collection:
            return False
        
        try:
            # Delete existing
            self._product_collection.delete(expr=f'product_id == "{product_id}"')
            # Insert new
            await self.insert_product_embedding(product_id, embedding, category)
            return True
        except Exception as e:
            logger.error("Failed to update product embedding", error=str(e))
            return False
    
    async def delete_product_embedding(self, product_id: str) -> bool:
        """Delete a product embedding"""
        if not self._connected or not self._product_collection:
            return False
        
        try:
            self._product_collection.delete(expr=f'product_id == "{product_id}"')
            return True
        except Exception as e:
            logger.error("Failed to delete product embedding", error=str(e))
            return False
    
    async def insert_user_embedding(
        self,
        user_id: str,
        embedding: List[float],
        updated_at: int
    ) -> int:
        """Insert a user embedding"""
        if not self._connected or not self._user_collection:
            return -1
        
        try:
            data = [
                [user_id],
                [embedding],
                [updated_at],
            ]
            result = self._user_collection.insert(data)
            return result.primary_keys[0]
        except Exception as e:
            logger.error("Failed to insert user embedding", error=str(e))
            return -1
    
    async def search_similar_users(
        self,
        embedding: List[float],
        limit: int = 10,
        exclude_ids: Optional[List[str]] = None
    ) -> List[Tuple[str, float]]:
        """Search for similar users by embedding"""
        if not self._connected or not self._user_collection:
            return []
        
        try:
            search_params = {
                "metric_type": "COSINE",
                "params": {"nprobe": 10}
            }
            
            expr = None
            if exclude_ids:
                expr = f"user_id not in {exclude_ids}"
            
            results = self._user_collection.search(
                data=[embedding],
                anns_field="embedding",
                param=search_params,
                limit=limit,
                expr=expr,
                output_fields=["user_id"]
            )
            
            similar_users = []
            for hits in results:
                for hit in hits:
                    user_id = hit.entity.get("user_id")
                    score = hit.score
                    similar_users.append((user_id, score))
            
            return similar_users
        except Exception as e:
            logger.error("Failed to search similar users", error=str(e))
            return []
    
    def get_collection_stats(self) -> Dict[str, Any]:
        """Get collection statistics"""
        stats = {}
        try:
            if self._product_collection:
                # Flush to ensure entity count is accurate after recent inserts
                self._product_collection.flush()
                stats["product_embeddings"] = {
                    "count": self._product_collection.num_entities
                }
            if self._user_collection:
                self._user_collection.flush()
                stats["user_embeddings"] = {
                    "count": self._user_collection.num_entities
                }
        except Exception as e:
            logger.warning("Failed to get collection stats", error=str(e))
        return stats


# Singleton instance
milvus_client = MilvusClient()
