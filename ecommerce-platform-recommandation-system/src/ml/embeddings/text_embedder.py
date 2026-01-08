"""
Text embedding generation using Sentence Transformers
"""

from typing import List, Optional
import numpy as np

from sentence_transformers import SentenceTransformer
from src.core.config import settings
from src.core.logging import get_logger

logger = get_logger(__name__)


class TextEmbedder:
    """Text embedding generator using Sentence-BERT"""
    
    def __init__(self, model_name: Optional[str] = None):
        self.model_name = model_name or settings.EMBEDDING_MODEL
        self._model: Optional[SentenceTransformer] = None
    
    @property
    def model(self) -> SentenceTransformer:
        """Lazy load the model"""
        if self._model is None:
            logger.info("Loading embedding model", model=self.model_name)
            self._model = SentenceTransformer(self.model_name)
            logger.info("Embedding model loaded", dimension=self.dimension)
        return self._model
    
    @property
    def dimension(self) -> int:
        """Get embedding dimension"""
        return self.model.get_sentence_embedding_dimension()
    
    def encode(
        self,
        text: str,
        normalize: bool = True
    ) -> List[float]:
        """Encode a single text to embedding"""
        embedding = self.model.encode(text, normalize_embeddings=normalize)
        return embedding.tolist()
    
    def encode_batch(
        self,
        texts: List[str],
        normalize: bool = True,
        batch_size: int = 32
    ) -> List[List[float]]:
        """Encode multiple texts to embeddings"""
        if not texts:
            return []
        
        embeddings = self.model.encode(
            texts,
            normalize_embeddings=normalize,
            batch_size=batch_size,
            show_progress_bar=len(texts) > 100
        )
        return embeddings.tolist()
    
    def similarity(
        self,
        embedding1: List[float],
        embedding2: List[float]
    ) -> float:
        """Calculate cosine similarity between two embeddings"""
        vec1 = np.array(embedding1)
        vec2 = np.array(embedding2)
        
        # Cosine similarity
        dot_product = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        
        if norm1 == 0 or norm2 == 0:
            return 0.0
        
        return float(dot_product / (norm1 * norm2))
    
    def batch_similarity(
        self,
        query_embedding: List[float],
        candidate_embeddings: List[List[float]]
    ) -> List[float]:
        """Calculate similarity between query and multiple candidates"""
        if not candidate_embeddings:
            return []
        
        query = np.array(query_embedding)
        candidates = np.array(candidate_embeddings)
        
        # Normalize
        query_norm = query / (np.linalg.norm(query) + 1e-8)
        candidates_norm = candidates / (np.linalg.norm(candidates, axis=1, keepdims=True) + 1e-8)
        
        # Cosine similarities
        similarities = np.dot(candidates_norm, query_norm)
        return similarities.tolist()


# Global instance
text_embedder = TextEmbedder()
