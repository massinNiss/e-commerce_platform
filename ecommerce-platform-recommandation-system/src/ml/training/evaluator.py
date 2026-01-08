"""
Model evaluation metrics
"""

from typing import Any, Dict, List, Tuple
import numpy as np

from src.core.logging import get_logger

logger = get_logger(__name__)


class RecommendationEvaluator:
    """Evaluator for recommendation models"""
    
    def __init__(self, k_values: List[int] = [5, 10, 20]):
        self.k_values = k_values
    
    def precision_at_k(
        self,
        recommended: List[str],
        relevant: List[str],
        k: int
    ) -> float:
        """Calculate Precision@K"""
        recommended_k = recommended[:k]
        relevant_set = set(relevant)
        hits = sum(1 for item in recommended_k if item in relevant_set)
        return hits / k if k > 0 else 0.0
    
    def recall_at_k(
        self,
        recommended: List[str],
        relevant: List[str],
        k: int
    ) -> float:
        """Calculate Recall@K"""
        recommended_k = set(recommended[:k])
        relevant_set = set(relevant)
        hits = len(recommended_k & relevant_set)
        return hits / len(relevant_set) if relevant_set else 0.0
    
    def average_precision(
        self,
        recommended: List[str],
        relevant: List[str]
    ) -> float:
        """Calculate Average Precision"""
        relevant_set = set(relevant)
        score = 0.0
        hits = 0
        
        for i, item in enumerate(recommended):
            if item in relevant_set:
                hits += 1
                score += hits / (i + 1)
        
        return score / len(relevant_set) if relevant_set else 0.0
    
    def dcg_at_k(self, scores: List[float], k: int) -> float:
        """Calculate DCG@K"""
        scores_k = scores[:k]
        return sum(score / np.log2(i + 2) for i, score in enumerate(scores_k))
    
    def ndcg_at_k(
        self,
        recommended: List[str],
        relevant: List[str],
        k: int
    ) -> float:
        """Calculate NDCG@K"""
        relevant_set = set(relevant)
        scores = [1.0 if item in relevant_set else 0.0 for item in recommended[:k]]
        ideal_scores = sorted(scores, reverse=True)
        
        dcg = self.dcg_at_k(scores, k)
        idcg = self.dcg_at_k(ideal_scores, k)
        
        return dcg / idcg if idcg > 0 else 0.0
    
    def hit_rate(
        self,
        recommended: List[str],
        relevant: List[str],
        k: int
    ) -> float:
        """Calculate Hit Rate@K (1 if any hit, 0 otherwise)"""
        recommended_k = set(recommended[:k])
        relevant_set = set(relevant)
        return 1.0 if recommended_k & relevant_set else 0.0
    
    def mrr(
        self,
        recommended: List[str],
        relevant: List[str]
    ) -> float:
        """Calculate Mean Reciprocal Rank"""
        relevant_set = set(relevant)
        for i, item in enumerate(recommended):
            if item in relevant_set:
                return 1.0 / (i + 1)
        return 0.0
    
    def evaluate(
        self,
        predictions: List[Tuple[List[str], List[str]]]
    ) -> Dict[str, float]:
        """
        Evaluate predictions.
        
        Args:
            predictions: List of (recommended_items, relevant_items) tuples
        
        Returns:
            Dictionary of metrics
        """
        metrics = {}
        
        for k in self.k_values:
            precisions = []
            recalls = []
            ndcgs = []
            hit_rates = []
            
            for recommended, relevant in predictions:
                precisions.append(self.precision_at_k(recommended, relevant, k))
                recalls.append(self.recall_at_k(recommended, relevant, k))
                ndcgs.append(self.ndcg_at_k(recommended, relevant, k))
                hit_rates.append(self.hit_rate(recommended, relevant, k))
            
            metrics[f"Precision@{k}"] = np.mean(precisions)
            metrics[f"Recall@{k}"] = np.mean(recalls)
            metrics[f"NDCG@{k}"] = np.mean(ndcgs)
            metrics[f"HitRate@{k}"] = np.mean(hit_rates)
        
        # MAP
        aps = [self.average_precision(r, rel) for r, rel in predictions]
        metrics["MAP"] = np.mean(aps)
        
        # MRR
        mrrs = [self.mrr(r, rel) for r, rel in predictions]
        metrics["MRR"] = np.mean(mrrs)
        
        return metrics
    
    def coverage(
        self,
        all_recommendations: List[List[str]],
        catalog_size: int
    ) -> float:
        """Calculate catalog coverage"""
        unique_items = set()
        for recs in all_recommendations:
            unique_items.update(recs)
        return len(unique_items) / catalog_size if catalog_size > 0 else 0.0
    
    def diversity(
        self,
        recommendations: List[str],
        item_similarities: Dict[Tuple[str, str], float]
    ) -> float:
        """Calculate intra-list diversity"""
        if len(recommendations) < 2:
            return 0.0
        
        total_distance = 0.0
        pairs = 0
        
        for i in range(len(recommendations)):
            for j in range(i + 1, len(recommendations)):
                pair = (recommendations[i], recommendations[j])
                similarity = item_similarities.get(pair, item_similarities.get((pair[1], pair[0]), 0.5))
                total_distance += 1 - similarity
                pairs += 1
        
        return total_distance / pairs if pairs > 0 else 0.0


# Global instance
evaluator = RecommendationEvaluator()
