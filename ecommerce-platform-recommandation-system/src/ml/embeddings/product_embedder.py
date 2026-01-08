"""
Product embedding service combining text and categorical features
"""

from typing import Any, Dict, List, Optional, Tuple
import numpy as np

from src.ml.embeddings.text_embedder import text_embedder
from src.core.logging import get_logger

logger = get_logger(__name__)


class ProductEmbedder:
    """Generate product embeddings from multiple features"""
    
    def __init__(self):
        self.text_embedder = text_embedder
        self._category_encoder: Dict[str, int] = {}
        self._brand_encoder: Dict[str, int] = {}
    
    def encode_product(
        self,
        name: str,
        description: Optional[str] = None,
        category: Optional[str] = None,
        brand: Optional[str] = None,
        include_categorical: bool = False
    ) -> List[float]:
        """
        Generate embedding for a product.
        
        For simplicity, we use the text embedding as the main representation.
        Categorical features can be included if needed for filtering.
        """
        # Combine text fields
        text_parts = [name]
        if description:
            text_parts.append(description)
        if category:
            text_parts.append(f"Category: {category}")
        if brand:
            text_parts.append(f"Brand: {brand}")
        
        combined_text = " ".join(text_parts)
        embedding = self.text_embedder.encode(combined_text)
        
        return embedding
    
    def encode_products_batch(
        self,
        products: List[Dict[str, Any]]
    ) -> List[List[float]]:
        """
        Generate embeddings for multiple products.
        
        Args:
            products: List of dicts with 'name', 'description', 'category', 'brand'
        """
        texts = []
        for p in products:
            parts = [p.get("name", "")]
            if p.get("description"):
                parts.append(p["description"])
            if p.get("category"):
                parts.append(f"Category: {p['category']}")
            if p.get("brand"):
                parts.append(f"Brand: {p['brand']}")
            texts.append(" ".join(parts))
        
        return self.text_embedder.encode_batch(texts)
    
    def find_similar(
        self,
        query_embedding: List[float],
        candidate_embeddings: List[Tuple[str, List[float]]],
        top_k: int = 10
    ) -> List[Tuple[str, float]]:
        """
        Find most similar products to query embedding.
        
        Args:
            query_embedding: The query product embedding
            candidate_embeddings: List of (product_id, embedding) tuples
            top_k: Number of results to return
        
        Returns:
            List of (product_id, similarity_score) tuples
        """
        if not candidate_embeddings:
            return []
        
        product_ids = [c[0] for c in candidate_embeddings]
        embeddings = [c[1] for c in candidate_embeddings]
        
        similarities = self.text_embedder.batch_similarity(
            query_embedding,
            embeddings
        )
        
        # Sort by similarity
        scored = list(zip(product_ids, similarities))
        scored.sort(key=lambda x: x[1], reverse=True)
        
        return scored[:top_k]
    
    def compute_user_profile_embedding(
        self,
        interacted_embeddings: List[Tuple[List[float], float]]
    ) -> List[float]:
        """
        Compute user profile embedding from interacted product embeddings.
        
        Args:
            interacted_embeddings: List of (embedding, weight) tuples
        
        Returns:
            Weighted average embedding representing user preferences
        """
        if not interacted_embeddings:
            return []
        
        embeddings = np.array([e[0] for e in interacted_embeddings])
        weights = np.array([e[1] for e in interacted_embeddings])
        
        # Normalize weights
        weights = weights / (weights.sum() + 1e-8)
        
        # Weighted average
        profile = np.sum(embeddings * weights[:, np.newaxis], axis=0)
        
        # Normalize the result
        profile = profile / (np.linalg.norm(profile) + 1e-8)
        
        return profile.tolist()


# Global instance
product_embedder = ProductEmbedder()
