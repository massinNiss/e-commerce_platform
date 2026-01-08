# Recommendation Service - Technical Report

## Overview
The **Recommendation Service** provides AI-powered personalized product recommendations using a hybrid ML approach combining content-based and collaborative filtering. Built with **FastAPI**, **Milvus**, and **PyTorch**.

---

## Architecture

```mermaid
graph TD
    A[Client] -->|REST API| B[Recommendation Backend]
    B -->|SQLAlchemy| C[(PostgreSQL)]
    B -->|Vector Search| D[(Milvus)]
    B -->|Caching| E[(Redis)]
    B -->|Sync| F[Product Service]
    D -->|Embeddings| G[Etcd]
    D -->|Storage| H[MinIO]
```

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| Framework | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 |
| Vector DB | Milvus 2.3.3 |
| ML Models | PyTorch, SBERT |
| Cache | Redis 7 |
| Embeddings | sentence-transformers |

---

## ML Models

### 1. Content-Based Model (SBERT)
- Uses `all-MiniLM-L6-v2` sentence transformer
- Generates 384-dimensional embeddings from product text
- Stored in Milvus for fast vector similarity search

### 2. Collaborative Filtering (NCF)
- Neural Collaborative Filtering model
- Learns user-item interaction patterns
- Auto-trains when 50+ interactions accumulated

### 3. Hybrid Model
- Combines Content + Collaborative + Popularity + Freshness
- Dynamic weight adjustment based on user activity:

| User Activity | Content | Collaborative | Popularity | Freshness |
|--------------|---------|---------------|------------|-----------|
| New (<5 interactions) | 40% | 10% | 35% | 15% |
| Warming (5-20) | 35% | 25% | 25% | 15% |
| Active (20+) | 30% | 45% | 15% | 10% |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/recommendations/user/{id}` | Personalized recommendations |
| `GET` | `/api/recommendations/product/{id}` | Similar products |
| `GET` | `/api/recommendations/trending/` | Trending products |
| `POST` | `/api/recommendations/events/` | Track user events |
| `POST` | `/api/recommendations/feedback/` | Submit feedback |
| `GET` | `/api/recommendations/admin/ml-status` | ML system status |
| `POST` | `/api/recommendations/admin/sync-products` | Sync from Product Service |
| `POST` | `/api/recommendations/admin/generate-embeddings` | Generate SBERT embeddings |
| `POST` | `/api/recommendations/admin/train-ncf-model` | Train NCF model |

---

## Recommendation Response

```json
{
  "data": {
    "user_id": "1",
    "recommendations": [
      {
        "product_id": "123",
        "score": 0.85,
        "reason": "Based on your interest in Electronics",
        "metadata": {
          "name": "Wireless Headphones",
          "price": 89.99,
          "category": "Electronics"
        },
        "position": 1
      }
    ],
    "algorithm": "hybrid",
    "model_version": "1.0.0"
  }
}
```

---

## Recommendation Badges

| Badge | Trigger |
|-------|---------|
| "Based on your interest in {category}" | Category affinity > 10% |
| "Similar to items you've viewed" | Content score > 0.2 |
| "Popular with similar shoppers" | Collaborative score > 0.2 |
| "Trending now" | Popularity score > 0.3 |
| "New arrival" | Product < 7 days old |

---

## Event Tracking

Supported event types:
- `view` - Product page view
- `add_to_cart` - Added to cart
- `purchase` - Completed purchase
- `favorite` - Added to favorites
- `remove_from_cart` - Removed from cart

### Event Request
```json
{
  "events": [
    {
      "user_id": "1",
      "product_id": "123",
      "event_type": "purchase",
      "timestamp": "2025-12-25T10:00:00Z"
    }
  ]
}
```

---

## ML Status Endpoint

```json
{
  "milvus_connected": true,
  "product_embeddings": 860,
  "ncf_trained": true,
  "ncf_users": 2,
  "ncf_items": 61
}
```

---

## Auto-Training Feature

The NCF model automatically trains when:
1. User interactions reach threshold (≥50)
2. Model not already trained

Triggered after processing events via internal API call.

---

## Kubernetes Deployment

| Resource | Value |
|----------|-------|
| Replicas | 3 |
| Image | `recommendation-backend:v19` |
| Port | 8000 |

### Supporting Services
| Service | Port | Purpose |
|---------|------|---------|
| recommendation-db | 5432 | User/Product/Interaction data |
| recommendation-redis | 6379 | Caching layer |
| recommendation-milvus | 19530 | Vector embeddings |
| recommendation-etcd | 2379 | Milvus metadata |
| recommendation-minio | 9000 | Milvus object storage |

---

## File Structure
```
ecommerce-platform-recommandation-system/
├── src/
│   ├── main.py                    # FastAPI app
│   ├── api/
│   │   └── v1/
│   │       ├── recommendations.py # Main endpoints
│   │       ├── events.py          # Event tracking
│   │       ├── admin.py           # Admin operations
│   │       └── trending.py
│   ├── ml/
│   │   ├── models/
│   │   │   ├── hybrid_model.py    # Main recommendation engine
│   │   │   ├── content_based.py   # SBERT similarity
│   │   │   └── ncf_model.py       # Neural Collaborative Filtering
│   │   └── embeddings/
│   │       └── product_embedder.py
│   ├── services/
│   │   ├── recommendation_service.py
│   │   ├── event_service.py       # Event processing
│   │   └── cache_service.py
│   ├── integrations/
│   │   └── milvus_client.py       # Vector DB client
│   └── repositories/
│       ├── user_repository.py
│       ├── product_repository.py
│       └── interaction_repository.py
├── Dockerfile
└── requirements.txt
```

---

## Key Features
- ✅ Hybrid ML recommendations (Content + Collaborative)
- ✅ Real-time event tracking
- ✅ SBERT embeddings (860 products)
- ✅ Milvus vector similarity search
- ✅ Auto-training NCF model
- ✅ Dynamic badge assignment
- ✅ 30-second auto-refresh in frontend
- ✅ Category diversity in results
- ✅ Cold-start handling for new users

