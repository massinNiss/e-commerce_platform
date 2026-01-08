"""
Model training script

Usage:
    python scripts/train_models.py --model content_based
    python scripts/train_models.py --model collaborative
    python scripts/train_models.py --model all
"""

import argparse
import asyncio
import sys
from datetime import datetime
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from src.core.logging import setup_logging, get_logger
from src.workers.tasks.model_training import (
    retrain_content_based_model,
    retrain_collaborative_model,
)

logger = get_logger(__name__)


def train_content_based():
    """Train content-based model"""
    logger.info("Starting content-based model training...")
    result = retrain_content_based_model()
    logger.info("Content-based training complete", result=result)
    return result


def train_collaborative():
    """Train collaborative filtering model"""
    logger.info("Starting collaborative filtering model training...")
    result = retrain_collaborative_model()
    logger.info("Collaborative training complete", result=result)
    return result


def main():
    parser = argparse.ArgumentParser(description="Train recommendation models")
    parser.add_argument(
        "--model",
        choices=["content_based", "collaborative", "all"],
        default="all",
        help="Which model to train"
    )
    args = parser.parse_args()
    
    setup_logging()
    
    start_time = datetime.utcnow()
    results = {}
    
    if args.model in ["content_based", "all"]:
        results["content_based"] = train_content_based()
    
    if args.model in ["collaborative", "all"]:
        results["collaborative"] = train_collaborative()
    
    elapsed = (datetime.utcnow() - start_time).total_seconds()
    
    print("\n" + "=" * 60)
    print("Training Complete")
    print("=" * 60)
    print(f"Total time: {elapsed:.2f} seconds")
    print(f"Results: {results}")
    print("=" * 60)


if __name__ == "__main__":
    main()
