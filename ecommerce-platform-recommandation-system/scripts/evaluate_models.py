"""
Model evaluation script

Evaluates recommendation models using standard metrics:
- MAP@K (Mean Average Precision at K)
- Recall@K
- NDCG@K (Normalized Discounted Cumulative Gain)
- Coverage
- Diversity

Usage:
    python scripts/evaluate_models.py
    python scripts/evaluate_models.py --k 10 --test-users 1000
"""

import argparse
import asyncio
import sys
from pathlib import Path
from typing import List, Dict, Any, Tuple
import numpy as np

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from src.core.logging import setup_logging, get_logger
from src.models.database import async_session_factory
from src.repositories.user_repository import UserRepository
from src.repositories.interaction_repository import InteractionRepository

logger = get_logger(__name__)


def precision_at_k(recommended: List[str], relevant: List[str], k: int) -> float:
    """Calculate Precision@K"""
    recommended_k = recommended[:k]
    relevant_set = set(relevant)
    hits = sum(1 for item in recommended_k if item in relevant_set)
    return hits / k if k > 0 else 0.0


def recall_at_k(recommended: List[str], relevant: List[str], k: int) -> float:
    """Calculate Recall@K"""
    recommended_k = set(recommended[:k])
    relevant_set = set(relevant)
    hits = len(recommended_k & relevant_set)
    return hits / len(relevant_set) if relevant_set else 0.0


def average_precision(recommended: List[str], relevant: List[str]) -> float:
    """Calculate Average Precision"""
    relevant_set = set(relevant)
    score = 0.0
    hits = 0
    
    for i, item in enumerate(recommended):
        if item in relevant_set:
            hits += 1
            score += hits / (i + 1)
    
    return score / len(relevant_set) if relevant_set else 0.0


def dcg_at_k(scores: List[float], k: int) -> float:
    """Calculate DCG@K"""
    scores_k = scores[:k]
    return sum(score / np.log2(i + 2) for i, score in enumerate(scores_k))


def ndcg_at_k(recommended: List[str], relevant: List[str], k: int) -> float:
    """Calculate NDCG@K"""
    relevant_set = set(relevant)
    
    # Relevance scores for recommended items
    scores = [1.0 if item in relevant_set else 0.0 for item in recommended[:k]]
    
    # Ideal scores (all relevant first)
    ideal_scores = sorted(scores, reverse=True)
    
    dcg = dcg_at_k(scores, k)
    idcg = dcg_at_k(ideal_scores, k)
    
    return dcg / idcg if idcg > 0 else 0.0


def coverage(all_recommendations: List[List[str]], catalog_size: int) -> float:
    """Calculate catalog coverage"""
    unique_items = set()
    for recs in all_recommendations:
        unique_items.update(recs)
    return len(unique_items) / catalog_size if catalog_size > 0 else 0.0


def diversity(recommendations: List[str], similarity_fn) -> float:
    """Calculate intra-list diversity (average pairwise distance)"""
    if len(recommendations) < 2:
        return 0.0
    
    total_distance = 0.0
    pairs = 0
    
    for i in range(len(recommendations)):
        for j in range(i + 1, len(recommendations)):
            similarity = similarity_fn(recommendations[i], recommendations[j])
            total_distance += 1 - similarity
            pairs += 1
    
    return total_distance / pairs if pairs > 0 else 0.0


async def get_test_data(num_users: int) -> List[Dict[str, Any]]:
    """Get test data with user interactions split into train/test"""
    async with async_session_factory() as session:
        user_repo = UserRepository(session)
        interaction_repo = InteractionRepository(session)
        
        # Get active users
        users = await user_repo.get_active_users(days=90, limit=num_users)
        
        test_data = []
        for user in users:
            # Get user's interactions
            interactions = await interaction_repo.get_user_interactions(
                user.id, limit=100
            )
            
            if len(interactions) < 10:
                continue  # Skip users with too few interactions
            
            # Split: 80% train, 20% test
            split_idx = int(len(interactions) * 0.8)
            train_items = [str(i.product_id) for i in interactions[split_idx:]]
            test_items = [str(i.product_id) for i in interactions[:split_idx]]
            
            test_data.append({
                "user_id": str(user.external_id),
                "train_items": train_items,
                "test_items": test_items
            })
        
        return test_data


async def evaluate(k: int, num_users: int):
    """Run evaluation"""
    setup_logging()
    
    logger.info(f"Loading test data for {num_users} users...")
    test_data = await get_test_data(num_users)
    
    if not test_data:
        logger.error("No test data available")
        return
    
    logger.info(f"Evaluating on {len(test_data)} users...")
    
    # Metrics accumulators
    map_scores = []
    recall_scores = []
    ndcg_scores = []
    all_recommendations = []
    
    # TODO: Get actual recommendations from the service
    # For now, this is a placeholder showing the evaluation structure
    
    for user_data in test_data:
        # In production, call recommendation service here
        # recommendations = await get_recommendations(user_data["user_id"], k)
        
        # Placeholder: random recommendations
        recommendations = user_data["train_items"][-k:] if user_data["train_items"] else []
        relevant = user_data["test_items"][:10]
        
        map_scores.append(average_precision(recommendations, relevant))
        recall_scores.append(recall_at_k(recommendations, relevant, k))
        ndcg_scores.append(ndcg_at_k(recommendations, relevant, k))
        all_recommendations.append(recommendations)
    
    # Calculate final metrics
    metrics = {
        f"MAP@{k}": np.mean(map_scores),
        f"Recall@{k}": np.mean(recall_scores),
        f"NDCG@{k}": np.mean(ndcg_scores),
        "Coverage": coverage(all_recommendations, 10000),  # Assume 10k products
    }
    
    return metrics


def main():
    parser = argparse.ArgumentParser(description="Evaluate recommendation models")
    parser.add_argument("--k", type=int, default=10, help="Top-K for metrics")
    parser.add_argument("--test-users", type=int, default=1000, help="Number of test users")
    args = parser.parse_args()
    
    metrics = asyncio.run(evaluate(args.k, args.test_users))
    
    print("\n" + "=" * 60)
    print("Model Evaluation Results")
    print("=" * 60)
    for metric, value in metrics.items():
        print(f"{metric}: {value:.4f}")
    print("=" * 60)


if __name__ == "__main__":
    main()
