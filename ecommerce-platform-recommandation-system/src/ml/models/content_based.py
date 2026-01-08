"""
Content-Based Filtering Model

Uses product embeddings and cosine similarity to recommend similar products.
"""

from typing import Any, Dict, List, Optional, Tuple
import numpy as np

from src.core.logging import get_logger

logger = get_logger(__name__)


class ContentBasedModel:
    """
    Content-Based Filtering using product embeddings.
    
    Recommends products similar to what the user has interacted with,
    based on product content (text, categories, etc.).
    """
    
    def __init__(self):
        self.name = "content_based"
        self.version = "1.0.0"
    
    def compute_user_profile(
        self,
        interacted_products: List[Dict[str, Any]],
        weights: Optional[List[float]] = None
    ) -> Optional[np.ndarray]:
        """
        Compute user profile from interacted product embeddings.
        
        Args:
            interacted_products: List of products with 'embedding' key
            weights: Optional interaction weights (view=1, purchase=5, etc.)
        
        Returns:
            User profile embedding as weighted average
        """
        embeddings = []
        for p in interacted_products:
            if p.get("embedding"):
                embeddings.append(np.array(p["embedding"]))
        
        if not embeddings:
            return None
        
        embeddings = np.array(embeddings)
        
        if weights is None:
            weights = np.ones(len(embeddings))
        else:
            weights = np.array(weights[:len(embeddings)])
        
        # Normalize weights
        weights = weights / (weights.sum() + 1e-8)
        
        # Weighted average
        profile = np.sum(embeddings * weights[:, np.newaxis], axis=0)
        
        # Normalize
        profile = profile / (np.linalg.norm(profile) + 1e-8)
        
        return profile
    
    def score_candidates(
        self,
        user_profile: np.ndarray,
        candidate_products: List[Dict[str, Any]]
    ) -> List[Tuple[str, float]]:
        """
        Score candidate products against user profile.
        
        Args:
            user_profile: User preference embedding
            candidate_products: Products with 'id' and 'embedding' keys
        
        Returns:
            List of (product_id, score) tuples sorted by score
        """
        scored = []
        
        for product in candidate_products:
            if not product.get("embedding"):
                continue
            
            embedding = np.array(product["embedding"])
            
            # Cosine similarity
            score = float(np.dot(user_profile, embedding))
            
            # Ensure score is in [0, 1]
            score = max(0.0, min(1.0, (score + 1) / 2))
            
            scored.append((product["id"], score))
        
        # Sort by score descending
        scored.sort(key=lambda x: x[1], reverse=True)
        
        return scored
    
    def find_similar_products(
        self,
        product_embedding: List[float],
        candidate_embeddings: List[Tuple[str, List[float]]],
        top_k: int = 10,
        min_score: float = 0.0
    ) -> List[Tuple[str, float]]:
        """
        Find products similar to a given product.
        
        Args:
            product_embedding: Query product embedding
            candidate_embeddings: List of (product_id, embedding) tuples
            top_k: Number of results
            min_score: Minimum similarity threshold
        
        Returns:
            List of (product_id, similarity_score) tuples
        """
        query = np.array(product_embedding)
        
        scored = []
        for product_id, embedding in candidate_embeddings:
            candidate = np.array(embedding)
            
            # Cosine similarity
            similarity = float(np.dot(query, candidate) / (
                np.linalg.norm(query) * np.linalg.norm(candidate) + 1e-8
            ))
            
            if similarity >= min_score:
                scored.append((product_id, similarity))
        
        # Sort by similarity descending
        scored.sort(key=lambda x: x[1], reverse=True)
        
        return scored[:top_k]
    
    def predict(
        self,
        user_interactions: List[Dict[str, Any]],
        candidate_products: List[Dict[str, Any]],
        top_k: int = 10,
        exclude_interacted: bool = True
    ) -> List[Tuple[str, float]]:
        """
        Generate recommendations for a user.
        
        Args:
            user_interactions: User's past interactions with products
            candidate_products: Pool of products to recommend from
            top_k: Number of recommendations
            exclude_interacted: Whether to exclude already interacted products
        
        Returns:
            List of (product_id, score) tuples
        """
        if not user_interactions:
            logger.debug("No user interactions for content-based prediction")
            return []
        
        # Extract embeddings and weights
        products_with_embeddings = []
        weights = []
        
        for interaction in user_interactions:
            product = interaction.get("product", {})
            if product.get("embedding"):
                products_with_embeddings.append(product)
                weights.append(interaction.get("weight", 1.0))
        
        if not products_with_embeddings:
            logger.debug("No product embeddings found")
            return []
        
        # Compute user profile
        user_profile = self.compute_user_profile(
            products_with_embeddings,
            weights
        )
        
        if user_profile is None:
            return []
        
        # Filter candidates
        interacted_ids = set()
        if exclude_interacted:
            for interaction in user_interactions:
                product = interaction.get("product", {})
                if product.get("id"):
                    interacted_ids.add(product["id"])
        
        filtered_candidates = [
            p for p in candidate_products
            if p.get("id") not in interacted_ids and p.get("embedding")
        ]
        
        # Score candidates
        scored = self.score_candidates(user_profile, filtered_candidates)
        
        return scored[:top_k]


# Global instance
content_based_model = ContentBasedModel()
