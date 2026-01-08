"""
Neural Collaborative Filtering (NCF) Model

Implements the NCF architecture combining GMF and MLP for collaborative filtering.
"""

from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from pathlib import Path

from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class NCFModel(nn.Module):
    """
    Neural Collaborative Filtering Model.
    
    Combines Generalized Matrix Factorization (GMF) and Multi-Layer Perceptron (MLP)
    for learning user-item interactions.
    """
    
    def __init__(
        self,
        num_users: int,
        num_items: int,
        embedding_dim: int = 64,
        mlp_layers: List[int] = [128, 64, 32],
        dropout: float = 0.2
    ):
        super().__init__()
        
        self.num_users = num_users
        self.num_items = num_items
        self.embedding_dim = embedding_dim
        
        # GMF embeddings
        self.user_embedding_gmf = nn.Embedding(num_users, embedding_dim)
        self.item_embedding_gmf = nn.Embedding(num_items, embedding_dim)
        
        # MLP embeddings
        self.user_embedding_mlp = nn.Embedding(num_users, embedding_dim)
        self.item_embedding_mlp = nn.Embedding(num_items, embedding_dim)
        
        # MLP layers
        mlp_input_dim = embedding_dim * 2
        layers = []
        for i, layer_size in enumerate(mlp_layers):
            layers.append(nn.Linear(mlp_input_dim if i == 0 else mlp_layers[i-1], layer_size))
            layers.append(nn.ReLU())
            layers.append(nn.Dropout(dropout))
        self.mlp = nn.Sequential(*layers)
        
        # Final prediction layer
        # GMF output (embedding_dim) + MLP output (last layer size)
        final_input_dim = embedding_dim + mlp_layers[-1]
        self.output_layer = nn.Linear(final_input_dim, 1)
        
        # Initialize weights
        self._init_weights()
    
    def _init_weights(self):
        """Initialize embedding weights"""
        nn.init.normal_(self.user_embedding_gmf.weight, std=0.01)
        nn.init.normal_(self.item_embedding_gmf.weight, std=0.01)
        nn.init.normal_(self.user_embedding_mlp.weight, std=0.01)
        nn.init.normal_(self.item_embedding_mlp.weight, std=0.01)
    
    def forward(
        self,
        user_ids: torch.Tensor,
        item_ids: torch.Tensor
    ) -> torch.Tensor:
        """
        Forward pass.
        
        Args:
            user_ids: Tensor of user indices
            item_ids: Tensor of item indices
        
        Returns:
            Predicted scores
        """
        # GMF path
        user_gmf = self.user_embedding_gmf(user_ids)
        item_gmf = self.item_embedding_gmf(item_ids)
        gmf_output = user_gmf * item_gmf  # Element-wise product
        
        # MLP path
        user_mlp = self.user_embedding_mlp(user_ids)
        item_mlp = self.item_embedding_mlp(item_ids)
        mlp_input = torch.cat([user_mlp, item_mlp], dim=-1)
        mlp_output = self.mlp(mlp_input)
        
        # Combine GMF and MLP
        combined = torch.cat([gmf_output, mlp_output], dim=-1)
        output = self.output_layer(combined)
        
        return torch.sigmoid(output).squeeze()
    
    def get_user_embedding(self, user_id: int) -> np.ndarray:
        """Get combined user embedding for similarity search"""
        with torch.no_grad():
            user_tensor = torch.LongTensor([user_id])
            gmf = self.user_embedding_gmf(user_tensor)
            mlp = self.user_embedding_mlp(user_tensor)
            combined = torch.cat([gmf, mlp], dim=-1)
            return combined.numpy().flatten()
    
    def get_item_embedding(self, item_id: int) -> np.ndarray:
        """Get combined item embedding for similarity search"""
        with torch.no_grad():
            item_tensor = torch.LongTensor([item_id])
            gmf = self.item_embedding_gmf(item_tensor)
            mlp = self.item_embedding_mlp(item_tensor)
            combined = torch.cat([gmf, mlp], dim=-1)
            return combined.numpy().flatten()


class CollaborativeFilteringModel:
    """
    Collaborative Filtering wrapper for NCF model.
    
    Handles model loading, user/item mapping, and prediction.
    """
    
    def __init__(self):
        self.name = "collaborative_filtering"
        self.version = "1.0.0"
        self.model: Optional[NCFModel] = None
        self.user_to_idx: Dict[str, int] = {}
        self.idx_to_user: Dict[int, str] = {}
        self.item_to_idx: Dict[str, int] = {}
        self.idx_to_item: Dict[int, str] = {}
        self._is_trained = False
    
    @property
    def is_trained(self) -> bool:
        return self._is_trained and self.model is not None
    
    def build_mappings(
        self,
        user_ids: List[str],
        item_ids: List[str]
    ) -> None:
        """Build user and item ID mappings"""
        self.user_to_idx = {uid: idx for idx, uid in enumerate(sorted(set(user_ids)))}
        self.idx_to_user = {idx: uid for uid, idx in self.user_to_idx.items()}
        self.item_to_idx = {iid: idx for idx, iid in enumerate(sorted(set(item_ids)))}
        self.idx_to_item = {idx: iid for iid, idx in self.item_to_idx.items()}
    
    def initialize_model(
        self,
        num_users: int,
        num_items: int,
        embedding_dim: int = 64
    ) -> None:
        """Initialize the NCF model"""
        self.model = NCFModel(
            num_users=num_users,
            num_items=num_items,
            embedding_dim=embedding_dim
        )
        logger.info(
            "Initialized NCF model",
            num_users=num_users,
            num_items=num_items,
            embedding_dim=embedding_dim
        )
    
    def predict_score(
        self,
        user_id: str,
        item_id: str
    ) -> float:
        """Predict score for a user-item pair"""
        if not self.is_trained:
            return 0.5  # Default score
        
        if user_id not in self.user_to_idx or item_id not in self.item_to_idx:
            return 0.5  # Unknown user or item
        
        user_idx = self.user_to_idx[user_id]
        item_idx = self.item_to_idx[item_id]
        
        with torch.no_grad():
            user_tensor = torch.LongTensor([user_idx])
            item_tensor = torch.LongTensor([item_idx])
            score = self.model(user_tensor, item_tensor)
            return float(score.item())
    
    def predict_batch(
        self,
        user_id: str,
        item_ids: List[str]
    ) -> List[Tuple[str, float]]:
        """Predict scores for multiple items for a user"""
        if not self.is_trained:
            return [(iid, 0.5) for iid in item_ids]
        
        if user_id not in self.user_to_idx:
            return [(iid, 0.5) for iid in item_ids]
        
        user_idx = self.user_to_idx[user_id]
        
        # Filter valid items
        valid_items = [(iid, self.item_to_idx[iid]) for iid in item_ids if iid in self.item_to_idx]
        
        if not valid_items:
            return [(iid, 0.5) for iid in item_ids]
        
        item_ids_valid, item_indices = zip(*valid_items)
        
        with torch.no_grad():
            user_tensor = torch.LongTensor([user_idx] * len(item_indices))
            item_tensor = torch.LongTensor(item_indices)
            scores = self.model(user_tensor, item_tensor)
            
            results = list(zip(item_ids_valid, scores.numpy().tolist()))
        
        # Add default scores for unknown items
        valid_set = set(item_ids_valid)
        for iid in item_ids:
            if iid not in valid_set:
                results.append((iid, 0.5))
        
        return results
    
    def recommend(
        self,
        user_id: str,
        candidate_item_ids: List[str],
        top_k: int = 10,
        exclude_items: Optional[List[str]] = None
    ) -> List[Tuple[str, float]]:
        """Generate recommendations for a user"""
        exclude_set = set(exclude_items or [])
        candidates = [iid for iid in candidate_item_ids if iid not in exclude_set]
        
        if not candidates:
            return []
        
        scored = self.predict_batch(user_id, candidates)
        scored.sort(key=lambda x: x[1], reverse=True)
        
        return scored[:top_k]
    
    def find_similar_users(
        self,
        user_id: str,
        top_k: int = 10
    ) -> List[Tuple[str, float]]:
        """Find users similar to the given user"""
        if not self.is_trained or user_id not in self.user_to_idx:
            return []
        
        user_idx = self.user_to_idx[user_id]
        user_embedding = self.model.get_user_embedding(user_idx)
        
        similarities = []
        for other_id, other_idx in self.user_to_idx.items():
            if other_id == user_id:
                continue
            
            other_embedding = self.model.get_user_embedding(other_idx)
            similarity = float(np.dot(user_embedding, other_embedding) / (
                np.linalg.norm(user_embedding) * np.linalg.norm(other_embedding) + 1e-8
            ))
            similarities.append((other_id, similarity))
        
        similarities.sort(key=lambda x: x[1], reverse=True)
        return similarities[:top_k]
    
    def save(self, path: str) -> None:
        """Save model to disk"""
        if not self.model:
            raise ValueError("No model to save")
        
        save_path = Path(path)
        save_path.parent.mkdir(parents=True, exist_ok=True)
        
        state = {
            "model_state": self.model.state_dict(),
            "user_to_idx": self.user_to_idx,
            "item_to_idx": self.item_to_idx,
            "num_users": self.model.num_users,
            "num_items": self.model.num_items,
            "embedding_dim": self.model.embedding_dim,
            "version": self.version,
        }
        torch.save(state, path)
        logger.info("Saved collaborative filtering model", path=path)
    
    def load(self, path: str) -> None:
        """Load model from disk"""
        state = torch.load(path, map_location="cpu")
        
        self.user_to_idx = state["user_to_idx"]
        self.idx_to_user = {v: k for k, v in self.user_to_idx.items()}
        self.item_to_idx = state["item_to_idx"]
        self.idx_to_item = {v: k for k, v in self.item_to_idx.items()}
        
        self.model = NCFModel(
            num_users=state["num_users"],
            num_items=state["num_items"],
            embedding_dim=state["embedding_dim"]
        )
        self.model.load_state_dict(state["model_state"])
        self.model.eval()
        self._is_trained = True
        
        self.version = state.get("version", "1.0.0")
        logger.info("Loaded collaborative filtering model", path=path, version=self.version)


# Global instance
collaborative_model = CollaborativeFilteringModel()
