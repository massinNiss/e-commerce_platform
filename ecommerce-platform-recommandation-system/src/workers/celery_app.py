"""
Celery application configuration
"""

from celery import Celery
from celery.schedules import crontab

from src.core.config import settings

# Create Celery app
celery_app = Celery(
    "recommendation_workers",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=[
        "src.workers.tasks.event_processing",
        "src.workers.tasks.embedding_update",
        "src.workers.tasks.model_training",
    ]
)

# Celery configuration
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,  # 1 hour max
    worker_prefetch_multiplier=1,
    worker_concurrency=4,
)

# Scheduled tasks
celery_app.conf.beat_schedule = {
    # Update trending cache every 30 minutes
    "update-trending-cache": {
        "task": "src.workers.tasks.event_processing.update_trending_cache",
        "schedule": crontab(minute="*/30"),
    },
    # Update product embeddings every hour
    "update-product-embeddings": {
        "task": "src.workers.tasks.embedding_update.update_missing_embeddings",
        "schedule": crontab(minute=0),
    },
    # Update popularity scores every 2 hours
    "update-popularity-scores": {
        "task": "src.workers.tasks.event_processing.update_popularity_scores",
        "schedule": crontab(minute=0, hour="*/2"),
    },
    # Retrain content-based model daily at 2 AM
    "retrain-content-model-daily": {
        "task": "src.workers.tasks.model_training.retrain_content_based_model",
        "schedule": crontab(minute=0, hour=2),
    },
    # Retrain collaborative model weekly on Sunday at 3 AM
    "retrain-collaborative-model-weekly": {
        "task": "src.workers.tasks.model_training.retrain_collaborative_model",
        "schedule": crontab(minute=0, hour=3, day_of_week=0),
    },
}
