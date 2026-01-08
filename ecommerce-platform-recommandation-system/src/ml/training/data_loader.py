"""
ML Training module - Data loader for training datasets
"""

from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime, timedelta
import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader

from src.core.logging import get_logger

logger = get_logger(__name__)


class InteractionDataset(Dataset):
    """PyTorch Dataset for user-item interactions"""
    
    def __init__(
        self,
        user_indices: List[int],
        item_indices: List[int],
        scores: List[float],
        negative_samples: int = 4
    ):
        self.user_indices = np.array(user_indices)
        self.item_indices = np.array(item_indices)
        self.scores = np.array(scores)
        self.negative_samples = negative_samples
        
        # Build item set for negative sampling
        self.all_items = set(self.item_indices)
        self.user_items = {}
        for u, i in zip(user_indices, item_indices):
            if u not in self.user_items:
                self.user_items[u] = set()
            self.user_items[u].add(i)
    
    def __len__(self) -> int:
        return len(self.user_indices) * (1 + self.negative_samples)
    
    def __getitem__(self, idx: int) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        # Positive samples
        if idx < len(self.user_indices):
            user = self.user_indices[idx]
            item = self.item_indices[idx]
            score = self.scores[idx]
        else:
            # Negative samples
            pos_idx = idx % len(self.user_indices)
            user = self.user_indices[pos_idx]
            
            # Sample negative item
            user_positives = self.user_items.get(user, set())
            negative_item = np.random.choice(list(self.all_items - user_positives))
            item = negative_item
            score = 0.0
        
        return (
            torch.LongTensor([user]),
            torch.LongTensor([item]),
            torch.FloatTensor([score])
        )


class TrainingDataLoader:
    """Data loader for model training"""
    
    def __init__(
        self,
        interactions: List[Tuple[str, str, float]],
        batch_size: int = 1024,
        negative_samples: int = 4,
        test_ratio: float = 0.1
    ):
        self.batch_size = batch_size
        self.negative_samples = negative_samples
        self.test_ratio = test_ratio
        
        # Build mappings
        user_ids = list(set(i[0] for i in interactions))
        item_ids = list(set(i[1] for i in interactions))
        
        self.user_to_idx = {uid: idx for idx, uid in enumerate(user_ids)}
        self.item_to_idx = {iid: idx for idx, iid in enumerate(item_ids)}
        self.idx_to_user = {idx: uid for uid, idx in self.user_to_idx.items()}
        self.idx_to_item = {idx: iid for iid, idx in self.item_to_idx.items()}
        
        # Convert interactions to indices
        self.user_indices = [self.user_to_idx[i[0]] for i in interactions]
        self.item_indices = [self.item_to_idx[i[1]] for i in interactions]
        self.scores = [min(i[2] / 10.0, 1.0) for i in interactions]
        
        # Split train/test
        self._split_data()
    
    def _split_data(self):
        """Split data into train and test sets"""
        n = len(self.user_indices)
        indices = np.random.permutation(n)
        split = int(n * (1 - self.test_ratio))
        
        train_idx = indices[:split]
        test_idx = indices[split:]
        
        self.train_users = [self.user_indices[i] for i in train_idx]
        self.train_items = [self.item_indices[i] for i in train_idx]
        self.train_scores = [self.scores[i] for i in train_idx]
        
        self.test_users = [self.user_indices[i] for i in test_idx]
        self.test_items = [self.item_indices[i] for i in test_idx]
        self.test_scores = [self.scores[i] for i in test_idx]
    
    def get_train_loader(self) -> DataLoader:
        """Get training data loader"""
        dataset = InteractionDataset(
            self.train_users,
            self.train_items,
            self.train_scores,
            self.negative_samples
        )
        return DataLoader(
            dataset,
            batch_size=self.batch_size,
            shuffle=True,
            num_workers=0
        )
    
    def get_test_loader(self) -> DataLoader:
        """Get test data loader"""
        dataset = InteractionDataset(
            self.test_users,
            self.test_items,
            self.test_scores,
            negative_samples=0
        )
        return DataLoader(
            dataset,
            batch_size=self.batch_size,
            shuffle=False,
            num_workers=0
        )
    
    @property
    def num_users(self) -> int:
        return len(self.user_to_idx)
    
    @property
    def num_items(self) -> int:
        return len(self.item_to_idx)
