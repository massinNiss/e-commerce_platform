"""
Model training orchestration
"""

from typing import Any, Dict, Optional
from datetime import datetime
import torch
import torch.nn as nn
from torch.utils.data import DataLoader

from src.ml.models.ncf_model import NCFModel
from src.ml.training.data_loader import TrainingDataLoader
from src.core.logging import get_logger

logger = get_logger(__name__)


class NCFTrainer:
    """Trainer for Neural Collaborative Filtering model"""
    
    def __init__(
        self,
        model: NCFModel,
        learning_rate: float = 0.001,
        weight_decay: float = 1e-5,
        device: str = "cpu"
    ):
        self.model = model.to(device)
        self.device = device
        self.optimizer = torch.optim.Adam(
            model.parameters(),
            lr=learning_rate,
            weight_decay=weight_decay
        )
        self.criterion = nn.BCELoss()
        
        self.train_losses = []
        self.val_losses = []
    
    def train_epoch(self, dataloader: DataLoader) -> float:
        """Train for one epoch"""
        self.model.train()
        total_loss = 0.0
        num_batches = 0
        
        for batch in dataloader:
            users, items, scores = batch
            users = users.squeeze().to(self.device)
            items = items.squeeze().to(self.device)
            scores = scores.squeeze().to(self.device)
            
            self.optimizer.zero_grad()
            predictions = self.model(users, items)
            loss = self.criterion(predictions, scores)
            loss.backward()
            self.optimizer.step()
            
            total_loss += loss.item()
            num_batches += 1
        
        return total_loss / num_batches if num_batches > 0 else 0.0
    
    def evaluate(self, dataloader: DataLoader) -> float:
        """Evaluate model on validation data"""
        self.model.eval()
        total_loss = 0.0
        num_batches = 0
        
        with torch.no_grad():
            for batch in dataloader:
                users, items, scores = batch
                users = users.squeeze().to(self.device)
                items = items.squeeze().to(self.device)
                scores = scores.squeeze().to(self.device)
                
                predictions = self.model(users, items)
                loss = self.criterion(predictions, scores)
                
                total_loss += loss.item()
                num_batches += 1
        
        return total_loss / num_batches if num_batches > 0 else 0.0
    
    def train(
        self,
        train_loader: DataLoader,
        val_loader: Optional[DataLoader] = None,
        epochs: int = 10,
        early_stopping_patience: int = 3
    ) -> Dict[str, Any]:
        """Full training loop"""
        start_time = datetime.utcnow()
        best_val_loss = float('inf')
        patience_counter = 0
        
        for epoch in range(epochs):
            train_loss = self.train_epoch(train_loader)
            self.train_losses.append(train_loss)
            
            val_loss = 0.0
            if val_loader:
                val_loss = self.evaluate(val_loader)
                self.val_losses.append(val_loss)
                
                # Early stopping
                if val_loss < best_val_loss:
                    best_val_loss = val_loss
                    patience_counter = 0
                else:
                    patience_counter += 1
                
                if patience_counter >= early_stopping_patience:
                    logger.info(f"Early stopping at epoch {epoch + 1}")
                    break
            
            logger.info(
                f"Epoch {epoch + 1}/{epochs} - "
                f"Train Loss: {train_loss:.4f} - "
                f"Val Loss: {val_loss:.4f}"
            )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds()
        
        return {
            "epochs_trained": epoch + 1,
            "final_train_loss": train_loss,
            "final_val_loss": val_loss,
            "best_val_loss": best_val_loss,
            "elapsed_seconds": elapsed,
        }


def train_ncf_model(
    interactions: list,
    embedding_dim: int = 64,
    epochs: int = 10,
    batch_size: int = 1024,
    learning_rate: float = 0.001,
    device: str = "cpu"
) -> tuple:
    """
    Train NCF model from scratch.
    
    Args:
        interactions: List of (user_id, item_id, score) tuples
        embedding_dim: Dimension of embeddings
        epochs: Number of training epochs
        batch_size: Training batch size
        learning_rate: Learning rate
        device: Device to train on
    
    Returns:
        Trained model and data loader (contains mappings)
    """
    logger.info(f"Training NCF model with {len(interactions)} interactions")
    
    # Create data loader
    data_loader = TrainingDataLoader(
        interactions,
        batch_size=batch_size,
        negative_samples=4,
        test_ratio=0.1
    )
    
    # Initialize model
    model = NCFModel(
        num_users=data_loader.num_users,
        num_items=data_loader.num_items,
        embedding_dim=embedding_dim
    )
    
    # Train
    trainer = NCFTrainer(model, learning_rate=learning_rate, device=device)
    metrics = trainer.train(
        train_loader=data_loader.get_train_loader(),
        val_loader=data_loader.get_test_loader(),
        epochs=epochs,
        early_stopping_patience=3
    )
    
    logger.info("Training complete", **metrics)
    
    return model, data_loader, metrics
