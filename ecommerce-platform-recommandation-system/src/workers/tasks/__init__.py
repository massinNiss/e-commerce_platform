"""Workers tasks package initialization"""

from src.workers.tasks.event_processing import (
    update_trending_cache,
    update_popularity_scores,
    process_event_batch,
)
from src.workers.tasks.embedding_update import (
    update_missing_embeddings,
    update_product_embedding,
    batch_update_embeddings,
)
from src.workers.tasks.model_training import (
    retrain_content_based_model,
    retrain_collaborative_model,
    evaluate_models,
)

__all__ = [
    "update_trending_cache",
    "update_popularity_scores",
    "process_event_batch",
    "update_missing_embeddings",
    "update_product_embedding",
    "batch_update_embeddings",
    "retrain_content_based_model",
    "retrain_collaborative_model",
    "evaluate_models",
]
