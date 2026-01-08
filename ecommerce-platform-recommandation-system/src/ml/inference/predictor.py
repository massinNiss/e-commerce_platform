"""
Model inference - loading and using trained models
"""

from typing import Any, Dict, List, Optional
from pathlib import Path
import torch

from src.ml.models.ncf_model import NCFModel, collaborative_model
from src.integrations.s3_client import s3_client
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class ModelLoader:
    """Utility for loading trained models"""
    
    def __init__(self, cache_dir: Optional[str] = None):
        self.cache_dir = Path(cache_dir or settings.MODEL_CACHE_DIR)
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.loaded_models: Dict[str, Any] = {}
    
    def load_collaborative_model(
        self,
        version: Optional[str] = None
    ) -> bool:
        """
        Load collaborative filtering model.
        
        Args:
            version: Model version (latest if None)
        
        Returns:
            True if successful
        """
        try:
            # Get version
            if version is None:
                version = s3_client.get_latest_version("collaborative_filtering")
                if not version:
                    logger.warning("No collaborative model versions found")
                    return False
            
            # Check local cache
            local_path = self.cache_dir / f"collaborative_{version}.pt"
            
            if not local_path.exists():
                # Download from S3
                logger.info(f"Downloading collaborative model version {version}")
                model_data = s3_client.download_model(
                    "collaborative_filtering",
                    version
                )
                
                if not model_data:
                    logger.error("Failed to download model")
                    return False
                
                local_path.write_bytes(model_data)
            
            # Load model
            collaborative_model.load(str(local_path))
            self.loaded_models["collaborative"] = {
                "version": version,
                "path": str(local_path)
            }
            
            logger.info(f"Loaded collaborative model version {version}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to load collaborative model: {e}")
            return False
    
    def get_model_info(self) -> Dict[str, Any]:
        """Get information about loaded models"""
        return {
            "collaborative": {
                "loaded": collaborative_model.is_trained,
                "version": collaborative_model.version if collaborative_model.is_trained else None,
                "num_users": len(collaborative_model.user_to_idx) if collaborative_model.is_trained else 0,
                "num_items": len(collaborative_model.item_to_idx) if collaborative_model.is_trained else 0,
            },
            "cache_dir": str(self.cache_dir),
            "cached_models": list(self.loaded_models.keys()),
        }


class Predictor:
    """High-level predictor for making recommendations"""
    
    def __init__(self):
        self.model_loader = ModelLoader()
        self._initialized = False
    
    async def initialize(self) -> None:
        """Initialize models for inference"""
        if self._initialized:
            return
        
        # Try to load collaborative model
        self.model_loader.load_collaborative_model()
        
        self._initialized = True
        logger.info("Predictor initialized")
    
    def predict_collaborative_scores(
        self,
        user_id: str,
        item_ids: List[str]
    ) -> Dict[str, float]:
        """
        Get collaborative filtering scores for items.
        
        Args:
            user_id: User identifier
            item_ids: List of item identifiers
        
        Returns:
            Dict mapping item_id to score
        """
        if not collaborative_model.is_trained:
            return {iid: 0.5 for iid in item_ids}
        
        results = collaborative_model.predict_batch(user_id, item_ids)
        return dict(results)
    
    def find_similar_users(
        self,
        user_id: str,
        top_k: int = 10
    ) -> List[tuple]:
        """Find users similar to the given user"""
        if not collaborative_model.is_trained:
            return []
        
        return collaborative_model.find_similar_users(user_id, top_k)


# Global instances
model_loader = ModelLoader()
predictor = Predictor()
