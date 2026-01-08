# ML Recommendation Service - Complete Technical Report

## Executive Summary

The Recommendation Service (`recommendation-backend`) is an advanced machine learning microservice that provides personalized product recommendations. It uses a hybrid approach combining:
- **Content-Based Filtering**: SBERT embeddings + Milvus vector search
- **Collaborative Filtering**: Neural Collaborative Filtering (NCF) model
- **Behavior Tracking**: Real-time user interaction tracking

This service powers the "Recommended for You" section and provides behavior-driven recommendation badges.

---

## Service Identity

| Property | Value |
|----------|-------|
| **Service Name** | recommendation-backend |
| **Technology Stack** | Python 3.11, FastAPI, PyTorch, Sentence-Transformers |
| **Container Image** | recommendation-backend:v17 |
| **Port** | 8000 |
| **Primary Database** | PostgreSQL 15 (recommendation_db) |
| **Vector Database** | Milvus 2.3 |
| **Cache** | Redis |
| **Source Path** | `ecommerce-platform-recommandation-system/` |

---

## What This Service Does

The Recommendation Service provides:

1. **Personalized Recommendations**: Products tailored to each user's interests
2. **Similar Products**: "Users also viewed" functionality
3. **Behavior Tracking**: Records views, clicks, purchases
4. **Smart Badges**: "Based on your interest in Electronics", "Similar to items you've viewed"
5. **Trending Products**: Popular items based on aggregate behavior
6. **ML Model Training**: Admin endpoints to retrain models

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
│  - Displays personalized recommendations                    │
│  - Shows recommendation badges                              │
│  - Sends behavior events (view, click, purchase)            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   NGINX Ingress Controller                   │
│  Routes: /api/recommendations/* → recommendation-backend    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                recommendation-backend                        │
├─────────────────────────────────────────────────────────────┤
│  API Layer (FastAPI)                                        │
│  ├── GET /user/{id}        → User recommendations           │
│  ├── GET /product/{id}     → Similar products               │
│  ├── POST /events          → Track behavior                 │
│  └── Admin endpoints       → Model training/status          │
│                                                             │
│  ML Layer (Hybrid Model)                                    │
│  ├── Content-Based: SBERT → Milvus similarity search        │
│  ├── Collaborative: NCF neural network                      │
│  └── Score Fusion: Weighted combination                     │
│                                                             │
│  Data Layer                                                 │
│  ├── PostgreSQL: Users, Interactions, Products             │
│  ├── Milvus: Product embeddings (384 dimensions)           │
│  └── Redis: Response caching                               │
└─────────────────────────────────────────────────────────────┘
         │                    │                    │
         ▼                    ▼                    ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ PostgreSQL   │    │ Milvus       │    │ Redis        │
│ Users,       │    │ 500 product  │    │ Response     │
│ Interactions │    │ embeddings   │    │ cache        │
└──────────────┘    └──────────────┘    └──────────────┘
```

---

## ML Pipeline Explained

### 1. Content-Based Filtering (SBERT + Milvus)

**How it works:**
1. Product text (name + description) is encoded using SBERT model
2. SBERT produces 384-dimensional embedding vectors
3. Vectors are stored in Milvus vector database
4. For similar products: Find nearest neighbors in vector space

```python
# Example: Product embedding
text = "Wireless Gaming Mouse with RGB lighting"
embedding = sbert_model.encode(text)  # [0.23, -0.45, 0.12, ...] (384 dims)

# Store in Milvus
milvus_client.insert(product_id=609, embedding=embedding)

# Search for similar products
similar = milvus_client.search(embedding, top_k=10)
# Returns: [609, 804, 610, 813, 805] with similarity scores
```

### 2. Collaborative Filtering (NCF)

**How it works:**
1. User interactions are tracked (views, purchases)
2. NCF learns user-item preferences from interaction patterns
3. Model predicts scores for items user hasn't seen

```python
# NCF Model Architecture
class NCF(nn.Module):
    def __init__(self, num_users, num_items, embedding_dim=64):
        self.user_embedding = nn.Embedding(num_users, embedding_dim)
        self.item_embedding = nn.Embedding(num_items, embedding_dim)
        self.mlp = nn.Sequential(
            nn.Linear(embedding_dim * 2, 128),
            nn.ReLU(),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )
    
    def forward(self, user_id, item_id):
        user_vec = self.user_embedding(user_id)
        item_vec = self.item_embedding(item_id)
        concat = torch.cat([user_vec, item_vec], dim=1)
        return self.mlp(concat)
```

### 3. Hybrid Score Fusion

The final recommendation score combines both approaches:

```python
final_score = (
    content_weight * content_score +
    collab_weight * collab_score +
    popularity_weight * popularity_score
)

# Default weights:
# content_weight = 0.4
# collab_weight = 0.4
# popularity_weight = 0.2
```

---

## Recommendation Badges Explained

The system generates specific badges based on WHY a product is recommended:

| Badge | Trigger Condition |
|-------|-------------------|
| "Based on your interest in [Category]" | User has >10% interactions in that category |
| "Similar to items you've viewed" | High content similarity score (>0.2) |
| "Popular with similar shoppers" | High collaborative score (>0.2) |
| "Trending now" | High popularity score (>0.3) |
| "Highly rated" | Final score >0.5 and no other reason |
| "New arrival" | Product created <7 days ago |
| "Recently added" | Product created 7-30 days ago |
| "Recommended for you" | Fallback when no specific reason |

### Badge Priority Order

1. Category affinity ("Based on your interest in...")
2. Content similarity ("Similar to items...")
3. Collaborative filtering ("Popular with similar...")
4. Popularity ("Trending now")
5. High score ("Highly rated")
6. Freshness ("New arrival" or "Recently added")
7. Fallback ("Recommended for you")

---

## API Endpoints Reference

### User Recommendations

| Method | Endpoint | Description | Parameters |
|--------|----------|-------------|------------|
| GET | `/user/{user_id}` | Personalized recommendations | `limit` (default: 10) |
| GET | `/product/{product_id}` | Similar products | `limit` (default: 5) |

### Behavior Tracking

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/events` | Track user behavior |

### Admin Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/ml-status` | Get ML pipeline status |
| POST | `/admin/sync-products` | Sync products from Product Service |
| POST | `/admin/generate-embeddings` | Generate SBERT embeddings |
| POST | `/admin/train-ncf-model` | Train NCF model |
| POST | `/admin/clear-cache` | Clear Redis cache |

---

## API Request/Response Examples

### Get User Recommendations

**Request:**
```http
GET /user/b78452ce-4e83-4b45-87df-02b79340ce0d?limit=5
```

**Response:**
```json
{
    "success": true,
    "data": {
        "user_id": "b78452ce-4e83-4b45-87df-02b79340ce0d",
        "recommendations": [
            {
                "product_id": "835",
                "score": 0.9959,
                "reason": "Based on your interest in Electronics",
                "metadata": {
                    "name": "Security Camera Set",
                    "price": 129.99,
                    "category": "Electronics"
                }
            },
            {
                "product_id": "418",
                "score": 0.7978,
                "reason": "Based on your interest in Home & Garden",
                "metadata": {
                    "name": "Gardening Tool Set",
                    "price": 49.99,
                    "category": "Home & Garden"
                }
            }
        ],
        "algorithm": "hybrid",
        "generated_at": "2025-12-25T17:35:00Z"
    }
}
```

### Track Behavior Event

**Request:**
```http
POST /events
Content-Type: application/json

{
    "user_id": "b78452ce-4e83-4b45-87df-02b79340ce0d",
    "product_id": "609",
    "event_type": "view",
    "metadata": {
        "source": "product_page",
        "session_id": "sess_123"
    }
}
```

**Response:**
```json
{
    "success": true,
    "message": "Event tracked successfully"
}
```

### Get ML Status

**Request:**
```http
GET /admin/ml-status
```

**Response:**
```json
{
    "milvus_connected": true,
    "product_embeddings": 500,
    "ncf_trained": true,
    "ncf_users": 2,
    "ncf_items": 71
}
```

---

## Data Models

### User Model

```python
class User:
    id: UUID
    external_id: str       # ID from Auth Service
    created_at: datetime
    updated_at: datetime
```

### Interaction Model

```python
class Interaction:
    id: UUID
    user_id: UUID
    product_id: str
    event_type: str        # "view", "click", "purchase", "add_to_cart"
    metadata: JSON
    created_at: datetime
```

### Product Embedding (Milvus)

```python
# Milvus Collection: "product_embeddings"
{
    "id": 609,
    "embedding": [0.23, -0.45, 0.12, ...],  # 384 dimensions
    "category": "Electronics"
}
```

---

## Infrastructure Components

### PostgreSQL (recommendation-db)

Stores:
- Users (mapped from Auth Service)
- Interactions (behavior events)
- Cached product metadata

### Milvus

Vector database for:
- 500 product embeddings
- Similarity search (L2 distance)
- IVF_FLAT index for fast retrieval

### Redis

Caches:
- User recommendations (TTL: 5 minutes)
- Popular products (TTL: 1 hour)
- Reduces database/model calls

### etcd + MinIO

Required by Milvus:
- etcd: Metadata storage
- MinIO: Vector file storage

---

## Environment Variables

| Variable | Purpose |
|----------|---------|
| POSTGRES_HOST | PostgreSQL host |
| POSTGRES_USER | DB username |
| POSTGRES_PASSWORD | DB password |
| POSTGRES_DB | Database name |
| MILVUS_HOST | Milvus server host |
| MILVUS_PORT | Milvus port (19530) |
| REDIS_HOST | Redis host |
| REDIS_PORT | Redis port (6379) |
| PRODUCT_SERVICE_URL | Product Service URL |
| AUTH_SERVICE_URL | Auth Service URL |
| SBERT_MODEL_NAME | Sentence-transformer model |

---

## Kubernetes Deployment

```yaml
# Main API Server
apiVersion: apps/v1
kind: Deployment
metadata:
  name: recommendation-backend
spec:
  replicas: 1
  template:
    spec:
      containers:
      - name: recommendation-backend
        image: recommendation-backend:v17
        ports:
        - containerPort: 8000
        env:
        - name: MILVUS_HOST
          value: "recommendation-milvus"
        - name: REDIS_HOST
          value: "recommendation-redis"
        # ... more env vars

# Supporting Services
# - recommendation-db (PostgreSQL)
# - recommendation-redis (Redis)
# - recommendation-milvus (Milvus)
# - recommendation-etcd (etcd)
# - recommendation-minio (MinIO)
```

---

## ML Model Training

### Train NCF Model

```bash
# Via API
POST /admin/train-ncf-model

# Response
{
    "status": "Training completed",
    "users": 2,
    "items": 71,
    "interactions": 321,
    "epochs": 20,
    "final_loss": 0.686
}
```

### Generate Embeddings

```bash
# Via API
POST /admin/generate-embeddings

# Response
{
    "status": "Embeddings generated",
    "products_processed": 500,
    "dimension": 384
}
```

---

## Common Issues and Troubleshooting

### Issue: Recommendations always show "New arrival"

**Cause**: Products have recent created_at dates OR user has no interactions
**Solution**: Update product dates or track user behaviors

### Issue: Milvus connection failed

**Cause**: Milvus, etcd, or MinIO pods not running
**Solution**: Check all Milvus dependencies are running

### Issue: NCF model not trained

**Cause**: Not enough interactions or model never trained
**Solution**: Call POST /admin/train-ncf-model

### Issue: 502 Bad Gateway

**Cause**: Pod running wrong Docker stage (celery beat instead of uvicorn)
**Solution**: Rebuild with `--target production`

---

## Key Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| fastapi | ^0.111.0 | Web framework |
| torch | ^2.0 (CPU) | Neural network |
| sentence-transformers | * | SBERT embeddings |
| pymilvus | ^2.3 | Milvus client |
| redis | * | Caching |
| sqlalchemy | ^2.0 | PostgreSQL ORM |

---

## Performance Metrics

| Metric | Value |
|--------|-------|
| Product Embeddings | 500 |
| Embedding Dimension | 384 |
| Recommendation Latency | ~50ms (cold), ~1ms (cached) |
| NCF Training Time | ~10 seconds |
| Cache TTL | 5 minutes |

---

*Report Version: 2.0 | Last Updated: 2025-12-25*
