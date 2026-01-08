"""
Model loading utilities
"""

from typing import Any, Dict, Optional
from pathlib import Path
import torch

from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


def load_torch_model(path: str, device: str = "cpu") -> Optional[Dict[str, Any]]:
    """
    Load a PyTorch model state dict.
    
    Args:
        path: Path to model file
        device: Device to load to
    
    Returns:
        Model state dict or None
    """
    try:
        return torch.load(path, map_location=device)
    except Exception as e:
        logger.error(f"Failed to load model from {path}: {e}")
        return None


def get_model_path(model_name: str, version: str) -> Path:
    """Get local path for a model"""
    cache_dir = Path(settings.MODEL_CACHE_DIR)
    cache_dir.mkdir(parents=True, exist_ok=True)
    return cache_dir / f"{model_name}_{version}.pt"


def list_cached_models() -> Dict[str, list]:
    """List all locally cached models"""
    cache_dir = Path(settings.MODEL_CACHE_DIR)
    
    if not cache_dir.exists():
        return {}
    
    models = {}
    for path in cache_dir.glob("*.pt"):
        parts = path.stem.rsplit("_", 1)
        if len(parts) == 2:
            name, version = parts
            if name not in models:
                models[name] = []
            models[name].append(version)
    
    return models


def clear_model_cache(model_name: Optional[str] = None) -> int:
    """
    Clear cached models.
    
    Args:
        model_name: Specific model to clear (all if None)
    
    Returns:
        Number of files deleted
    """
    cache_dir = Path(settings.MODEL_CACHE_DIR)
    
    if not cache_dir.exists():
        return 0
    
    pattern = f"{model_name}_*.pt" if model_name else "*.pt"
    deleted = 0
    
    for path in cache_dir.glob(pattern):
        try:
            path.unlink()
            deleted += 1
            logger.info(f"Deleted cached model: {path.name}")
        except Exception as e:
            logger.warning(f"Failed to delete {path.name}: {e}")
    
    return deleted
