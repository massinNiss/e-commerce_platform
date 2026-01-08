"""
Hybrid Recommendation Model

Combines Content-Based and Collaborative Filtering with dynamic weighting.
"""

from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime, timedelta, timezone
import numpy as np

from src.ml.models.content_based import ContentBasedModel, content_based_model
from src.ml.models.ncf_model import CollaborativeFilteringModel, collaborative_model
from src.core.logging import get_logger

logger = get_logger(__name__)


class HybridRecommendationModel:
    """
    Hybrid Recommendation Engine.
    
    Combines multiple recommendation signals:
    - Content-Based Filtering (product similarity)
    - Collaborative Filtering (user behavior patterns)
    - Popularity (trending products)
    - Freshness (new products boost)
    
    Final Score = α × Content + β × Collaborative + γ × Popularity + δ × Freshness
    
    Weights are dynamically adjusted based on:
    - User activity level (cold start handling)
    - Product newness
    - Available data
    """
    
    def __init__(
        self,
        content_weight: float = 0.35,
        collaborative_weight: float = 0.40,
        popularity_weight: float = 0.15,
        freshness_weight: float = 0.10
    ):
        self.name = "hybrid"
        self.version = "1.0.0"
        
        # Default weights (should sum to 1.0)
        self.default_weights = {
            "content": content_weight,
            "collaborative": collaborative_weight,
            "popularity": popularity_weight,
            "freshness": freshness_weight
        }
        
        # Model references
        self.content_model = content_based_model
        self.collaborative_model = collaborative_model
        
        # Popularity data (should be updated periodically)
        self.popularity_scores: Dict[str, float] = {}
        self.max_popularity: float = 1.0
        
        # Freshness decay parameter (days)
        self.freshness_decay_days: float = 30.0
    
    def update_popularity_scores(
        self,
        product_interactions: Dict[str, int]
    ) -> None:
        """
        Update popularity scores from interaction counts.
        
        Args:
            product_interactions: Dict mapping product_id to interaction count
        """
        if not product_interactions:
            return
        
        max_count = max(product_interactions.values())
        self.max_popularity = max(1.0, np.log1p(max_count))
        
        self.popularity_scores = {
            pid: np.log1p(count) / self.max_popularity
            for pid, count in product_interactions.items()
        }
        
        logger.info(
            "Updated popularity scores",
            num_products=len(self.popularity_scores),
            max_popularity=self.max_popularity
        )
    
    def compute_freshness_score(
        self,
        created_at: datetime,
        reference_time: Optional[datetime] = None
    ) -> float:
        """
        Compute freshness score using exponential decay.
        
        Score = exp(-λ × days_since_created)
        
        Args:
            created_at: Product creation timestamp
            reference_time: Reference time (default: now)
        
        Returns:
            Freshness score between 0 and 1
        """
        if reference_time is None:
            reference_time = datetime.now(timezone.utc)
        
        # Make created_at timezone-aware if it's naive
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        
        days_old = (reference_time - created_at).total_seconds() / 86400
        decay_rate = 1.0 / self.freshness_decay_days
        
        return float(np.exp(-decay_rate * max(0, days_old)))
    
    def compute_heuristic_content_score(
        self,
        product: Dict[str, Any],
        user_interactions: List[Dict[str, Any]],
        category_weights: Dict[str, float]
    ) -> float:
        """
        Compute content similarity score using heuristics (no ML embeddings).
        
        Uses category matching and interaction patterns to simulate content-based filtering.
        
        Args:
            product: Product to score
            user_interactions: User's past interactions
            category_weights: Dict of category -> weight (based on interaction counts)
        
        Returns:
            Content similarity score (0.0 to 1.0)
        """
        if not user_interactions:
            return 0.0
        
        score = 0.0
        product_category = product.get("category", "")
        
        # Category match: primary content signal
        if product_category and product_category in category_weights:
            # Strong category affinity based on user's interaction distribution
            category_affinity = category_weights[product_category]
            score += category_affinity * 0.7  # 70% weight to category
        
        # Check if user interacted with similar products (same category)
        interacted_product_ids = set()
        category_interactions = 0
        
        for interaction in user_interactions:
            prod = interaction.get("product", {})
            if prod.get("id"):
                interacted_product_ids.add(prod["id"])
            if prod.get("category") == product_category:
                category_interactions += 1
        
        # Interaction frequency boost: more category interactions = higher score
        if category_interactions > 0:
            freq_score = min(1.0, category_interactions / 10.0)  # Cap at 10 interactions
            score += freq_score * 0.3  # 30% weight to frequency
        
        # Novelty penalty: if already interacted with this product, lower score
        if product.get("id") in interacted_product_ids:
            score *= 0.3  # Reduce score for already-seen products
        
        return min(1.0, score)
    
    def compute_heuristic_collaborative_score(
        self,
        product: Dict[str, Any],
        global_interactions: Dict[str, int]
    ) -> float:
        """
        Compute collaborative filtering score using heuristics (no NCF model).
        
        Uses global interaction patterns as a proxy for "what similar users liked".
        
        Args:
            product: Product to score
            global_interactions: Dict of product_id -> total interaction count
        
        Returns:
            Collaborative score (0.0 to 1.0)
        """
        product_id = str(product.get("id", ""))
        if not product_id or not global_interactions:
            return 0.0
        
        # Get interaction count for this product
        count = global_interactions.get(product_id, 0)
        
        if count == 0:
            return 0.0
        
        # Normalize: log scale to handle outliers
        max_count = max(global_interactions.values()) if global_interactions else 1
        normalized = np.log1p(count) / np.log1p(max_count)
        
        return float(normalized)

    
    def get_dynamic_weights(
        self,
        user_interaction_count: int,
        has_collaborative_data: bool = True
    ) -> Dict[str, float]:
        """
        Compute dynamic weights based on user activity level.
        
        Cold start users get higher content/popularity weights.
        Active users get higher collaborative weights.
        
        Args:
            user_interaction_count: Number of user interactions
            has_collaborative_data: Whether collaborative model has data for user
        
        Returns:
            Dict of weights for each component
        """
        weights = self.default_weights.copy()
        
        # Cold start handling
        if user_interaction_count < 5:
            # New user: rely more on popularity and content
            weights["content"] = 0.40
            weights["collaborative"] = 0.10
            weights["popularity"] = 0.35
            weights["freshness"] = 0.15
        elif user_interaction_count < 20:
            # Warming up: gradually increase collaborative
            weights["content"] = 0.35
            weights["collaborative"] = 0.25
            weights["popularity"] = 0.25
            weights["freshness"] = 0.15
        else:
            # Active user: trust collaborative more
            weights["content"] = 0.30
            weights["collaborative"] = 0.45
            weights["popularity"] = 0.15
            weights["freshness"] = 0.10
        
        # If no collaborative data, redistribute to content
        if not has_collaborative_data:
            collab_weight = weights["collaborative"]
            weights["collaborative"] = 0.0
            weights["content"] += collab_weight * 0.7
            weights["popularity"] += collab_weight * 0.3
        
        # Normalize to sum to 1
        total = sum(weights.values())
        weights = {k: v / total for k, v in weights.items()}
        
        return weights
    
    def score_product(
        self,
        product: Dict[str, Any],
        content_score: float,
        collaborative_score: float,
        weights: Dict[str, float],
        category_weights: Optional[Dict[str, float]] = None
    ) -> float:
        """
        Compute final hybrid score for a product.
        
        Args:
            product: Product data with 'id', 'created_at'
            content_score: Score from content-based model
            collaborative_score: Score from collaborative model
            weights: Weight dict for each component
            category_weights: Dict mapping category to interaction weight (0-1)
        
        Returns:
            Final hybrid score
        """
        # Get popularity score
        popularity_score = self.popularity_scores.get(product.get("id", ""), 0.5)
        
        # Get freshness score
        created_at = product.get("created_at")
        if isinstance(created_at, datetime):
            freshness_score = self.compute_freshness_score(created_at)
        else:
            freshness_score = 0.5
        
        # Compute weighted sum
        final_score = (
            weights["content"] * content_score +
            weights["collaborative"] * collaborative_score +
            weights["popularity"] * popularity_score +
            weights["freshness"] * freshness_score
        )
        
        # Apply proportional category affinity boost based on user's interaction distribution
        if category_weights:
            product_category = product.get("category")
            if product_category and product_category in category_weights:
                # Proportional boost: categories with more interactions get higher boost
                # Max boost is 50% for 100% of interactions, scales down proportionally
                category_weight = category_weights[product_category]
                boost_factor = 1.0 + (0.5 * category_weight)  # 1.0 to 1.5 boost
                final_score = final_score * boost_factor
        
        return min(1.0, max(0.0, final_score))
    
    def recommend(
        self,
        user_id: str,
        user_interactions: List[Dict[str, Any]],
        candidate_products: List[Dict[str, Any]],
        top_k: int = 10,
        exclude_interacted: bool = True,
        context: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Generate hybrid recommendations for a user.
        
        Args:
            user_id: User identifier
            user_interactions: User's interaction history
            candidate_products: Pool of products to recommend from
            top_k: Number of recommendations
            exclude_interacted: Exclude already interacted products
            context: Additional context (page, session, etc.)
        
        Returns:
            List of recommendations with scores and reasons
        """
        if not candidate_products:
            return []
        
        # Determine excluded products
        interacted_ids = set()
        if exclude_interacted:
            for interaction in user_interactions:
                product = interaction.get("product", {})
                if product.get("id"):
                    interacted_ids.add(product["id"])
        
        # Filter candidates
        filtered_candidates = [
            p for p in candidate_products
            if p.get("id") not in interacted_ids
        ]
        
        if not filtered_candidates:
            return []
        
        # Get dynamic weights
        has_collab_data = self.collaborative_model.is_trained and user_id in self.collaborative_model.user_to_idx
        weights = self.get_dynamic_weights(
            len(user_interactions),
            has_collab_data
        )
        
        logger.debug(
            "Using dynamic weights",
            user_id=user_id,
            weights=weights,
            interaction_count=len(user_interactions)
        )
        
        # Get content-based scores
        content_scores = {}
        if weights["content"] > 0 and user_interactions:
            content_results = self.content_model.predict(
                user_interactions,
                filtered_candidates,
                top_k=len(filtered_candidates),
                exclude_interacted=False
            )
            content_scores = dict(content_results)
        
        # Get collaborative scores
        collab_scores = {}
        if weights["collaborative"] > 0 and has_collab_data:
            candidate_ids = [p["id"] for p in filtered_candidates if p.get("id")]
            collab_results = self.collaborative_model.predict_batch(
                user_id,
                candidate_ids
            )
            collab_scores = dict(collab_results)
        
        # Compute proportional category weights from interaction history
        category_counts = {}
        total_interactions = 0
        for interaction in user_interactions:
            product_data = interaction.get("product", {})
            if product_data.get("category"):
                cat = product_data["category"]
                category_counts[cat] = category_counts.get(cat, 0) + 1
                total_interactions += 1
        
        # Normalize to weights (0.0 to 1.0)
        category_weights = {}
        if total_interactions > 0:
            for cat, count in category_counts.items():
                category_weights[cat] = count / total_interactions
        
        # Score all candidates
        scored_products = []
        
        # Compute global interactions for collaborative heuristic
        global_interactions = {}
        for interaction in user_interactions:
            prod_id = str(interaction.get("product", {}).get("id", ""))
            if prod_id:
                global_interactions[prod_id] = global_interactions.get(prod_id, 0) + 1
        
        for product in filtered_candidates:
            product_id = product.get("id")
            if not product_id:
                continue
            
            # Get ML scores or use heuristic fallbacks
            content_score = content_scores.get(product_id, 0)
            collab_score = collab_scores.get(product_id, 0)
            
            # Use heuristic content score if ML score is 0
            if content_score == 0:
                content_score = self.compute_heuristic_content_score(
                    product, user_interactions, category_weights
                )
            
            # Use heuristic collaborative score if ML score is 0
            if collab_score == 0:
                collab_score = self.compute_heuristic_collaborative_score(
                    product, global_interactions
                )
            
            final_score = self.score_product(
                product,
                content_score,
                collab_score,
                weights,
                category_weights
            )
            
            # Determine primary reason based on recommendation source
            reasons = []
            
            # Check if product category matches user's browsed categories (category affinity)
            product_category = product.get("category")
            if product_category and product_category in category_weights:
                cat_weight = category_weights[product_category]
                if cat_weight > 0.1:  # User has any meaningful interaction with this category
                    # Use specific category name in the reason
                    reasons.append(f"Based on your interest in {product_category}")
            
            # Content-based filtering reason (similar products)
            if content_score > 0.2:
                reasons.append("Similar to items you've viewed")
            
            # Collaborative filtering reason (users with similar behavior)
            if collab_score > 0.2:
                reasons.append("Popular with similar shoppers")
            
            # Popularity reason (based on interaction count)
            pop_score = self.popularity_scores.get(product_id, 0)
            if pop_score > 0.3:
                reasons.append("Trending now")
            
            # High score recommendation
            if final_score > 0.5 and not reasons:
                reasons.append("Highly rated")
            
            # Freshness reason - only for truly new products (within 7 days)
            if product.get("created_at"):
                created_at = product["created_at"]
                if isinstance(created_at, datetime):
                    now = datetime.now(timezone.utc)
                    if created_at.tzinfo is None:
                        created_at = created_at.replace(tzinfo=timezone.utc)
                    days_old = (now - created_at).days
                    if days_old < 7:
                        reasons.append("New arrival")
                    elif days_old < 30 and not reasons:
                        reasons.append("Recently added")
            
            # Fallback reason
            reason = reasons[0] if reasons else "Recommended for you"
            
            scored_products.append({
                "product_id": product_id,
                "score": final_score,
                "reason": reason,
                "scores": {
                    "content": content_score,
                    "collaborative": collab_score,
                    "popularity": self.popularity_scores.get(product_id, 0.5),
                },
                "metadata": {
                    "name": product.get("name"),
                    "price": product.get("price"),
                    "category": product.get("category"),
                }
            })
        
        # Sort by score
        scored_products.sort(key=lambda x: x["score"], reverse=True)
        
        # Add category diversity: ensure mixed categories in top results
        if len(scored_products) > top_k:
            diversified = []
            seen_categories = {}
            remaining = []
            
            for product in scored_products:
                cat = product.get("metadata", {}).get("category", "Other")
                # Allow max 3 products per category in diversified list
                if seen_categories.get(cat, 0) < 3:
                    diversified.append(product)
                    seen_categories[cat] = seen_categories.get(cat, 0) + 1
                else:
                    remaining.append(product)
                
                if len(diversified) >= top_k:
                    break
            
            # If we don't have enough, add from remaining
            while len(diversified) < top_k and remaining:
                diversified.append(remaining.pop(0))
            
            return diversified[:top_k]
        
        return scored_products[:top_k]
    
    def find_similar_products(
        self,
        product: Dict[str, Any],
        candidate_products: List[Dict[str, Any]],
        top_k: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Find products similar to a given product.
        
        This is primarily content-based with popularity boost.
        
        Args:
            product: Source product
            candidate_products: Pool of candidates
            top_k: Number of results
        
        Returns:
            List of similar products with scores
        """
        product_id = product.get("id")
        product_embedding = product.get("embedding")
        
        if not product_embedding:
            return []
        
        # Filter out the source product
        candidates = [p for p in candidate_products if p.get("id") != product_id]
        
        if not candidates:
            return []
        
        # Get content-based similarities
        candidate_embeddings = [
            (p["id"], p["embedding"])
            for p in candidates
            if p.get("embedding")
        ]
        
        similar = self.content_model.find_similar_products(
            product_embedding,
            candidate_embeddings,
            top_k=len(candidate_embeddings)
        )
        
        # Create result with popularity boost
        results = []
        similar_dict = dict(similar)
        
        for candidate in candidates:
            cid = candidate.get("id")
            if cid not in similar_dict:
                continue
            
            content_score = similar_dict[cid]
            popularity_score = self.popularity_scores.get(cid, 0.5)
            
            # Blend content similarity with small popularity boost
            final_score = 0.85 * content_score + 0.15 * popularity_score
            
            results.append({
                "product_id": cid,
                "similarity_score": final_score,
                "metadata": {
                    "name": candidate.get("name"),
                    "price": candidate.get("price"),
                    "category": candidate.get("category"),
                }
            })
        
        results.sort(key=lambda x: x["similarity_score"], reverse=True)
        return results[:top_k]


# Global instance
hybrid_model = HybridRecommendationModel()
