# Intelligent Recommendation System Microservice - Complete Technical Documentation

## Executive Summary

This document provides a comprehensive technical explanation of an Intelligent Recommendation System Microservice designed for e-commerce platforms. The system uses machine learning to provide personalized product recommendations, similar product suggestions, and trending product discovery. It integrates with existing microservices (Authentication, Product, Order, Payment) while maintaining loose coupling through a hybrid REST + Event-Driven architecture.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Technology Stack](#2-technology-stack)
3. [Machine Learning Models](#3-machine-learning-models)
4. [Database Design](#4-database-design)
5. [API Specification](#5-api-specification)
6. [Data Pipeline](#6-data-pipeline)
7. [Training Pipeline](#7-training-pipeline)
8. [Caching Strategy](#8-caching-strategy)
9. [Deployment](#9-deployment)
10. [Integration Patterns](#10-integration-patterns)
11. [Code Structure](#11-code-structure)

---

## 1. Architecture Overview

### 1.1 System Architecture

The recommendation system follows a **Hybrid Architecture** combining:

1. **REST API** for synchronous, real-time recommendation requests
2. **Event-Driven** processing via Kafka for asynchronous data ingestion
3. **Background Workers** (Celery) for long-running tasks like model training

### 1.2 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT APPLICATIONS                         │
│                    (Web App, Mobile App, API Clients)               │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY                               │
│                        (Kong / Nginx)                               │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
        ▼                       ▼                       ▼
┌───────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Auth Service │     │ Product Service │     │  Order Service  │
│  (Existing)   │     │   (Existing)    │     │   (Existing)    │
└───────────────┘     └────────┬────────┘     └────────┬────────┘
                               │                       │
                               └───────────┬───────────┘
                                           │ Events (Kafka)
                                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    RECOMMENDATION SERVICE                           │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      FastAPI Application                       │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │ │
│  │  │  /recs   │ │ /trending│ │ /feedback│ │     /events      │   │ │ 
│  │  │  /user   │ │          │ │          │ │                  │   │ │ 
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      ML Layer                                  │ │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐   │ │
│  │  │ Content-    │ │ Collaborativ │    Hybrid Ensemble      │   │ │
│  │  │ Based       │ │ Filtering   │ │                         │   │ │
│  │  │ (Embeddings)│ │ (NCF)       │ │ Score = α×CB + β×CF +   │   │ │
│  │  │             │ │             │ │         γ×Pop + δ×Fresh │   │ │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘   │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                   Celery Workers                               │ │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐    │ │
│  │  │ Event        │ │ Embedding    │ │ Model Training       │    │ │
│  │  │ Processing   │ │ Updates      │ │                      │    │ │
│  │  └──────────────┘ └──────────────┘ └──────────────────────┘    │ │
│  └────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
        ▼                       ▼                       ▼
┌───────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  PostgreSQL   │     │     Redis       │     │     Milvus      │
│  (Relational) │     │    (Cache)      │     │ (Vector Search) │
└───────────────┘     └─────────────────┘     └─────────────────┘
```

### 1.3 Why Hybrid Architecture?

| Requirement | Solution | Justification |
|-------------|----------|---------------|
| Low-latency recommendations | REST API | Synchronous, cacheable responses |
| High-volume event ingestion | Kafka | Decoupled, scalable, fault-tolerant |
| Model training | Celery Workers | Background processing, non-blocking |
| Real-time updates | Redis Cache | Sub-millisecond access |
| Similarity search | Milvus | Optimized for vector operations |

---

## 2. Technology Stack

### 2.1 Core Technologies

| Component | Technology | Purpose |
|-----------|------------|---------|
| **API Framework** | FastAPI (Python 3.11) | High-performance async API server |
| **Database** | PostgreSQL 15 | Relational data storage |
| **Cache** | Redis 7 | Recommendation caching, feature store |
| **Vector Database** | Milvus 2.3 | Product embedding similarity search |
| **Message Broker** | Apache Kafka | Event streaming from other services |
| **Task Queue** | Celery | Background job processing |
| **ML Framework** | PyTorch 2.0 | Neural network training |
| **Embeddings** | Sentence-BERT | Text to vector conversion |
| **Model Storage** | MinIO (S3-compatible) | ML model artifacts |

### 2.2 Python Dependencies

```
# Core Framework
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic-settings==2.1.0

# Database
sqlalchemy[asyncio]==2.0.23
asyncpg==0.29.0
alembic==1.12.1

# Cache & Message Queue
redis==5.0.1
aiokafka==0.9.0
celery==5.3.4

# Vector Database
pymilvus==2.3.3

# Machine Learning
torch==2.1.0
numpy==1.26.2
scipy==1.11.4
scikit-learn==1.3.2
sentence-transformers==2.2.2

# Monitoring
prometheus-client==0.19.0
structlog==23.2.0
```

---

## 3. Machine Learning Models

### 3.1 Three-Layer Intelligence Architecture

The recommendation system uses a **three-layer approach**:

```
Layer A: Content-Based Filtering
         ↓
Layer B: Collaborative Filtering (NCF)
         ↓
Layer C: Hybrid Ensemble (Weighted Combination)
```

### 3.2 Layer A: Content-Based Filtering

**Purpose**: Recommend products similar to what the user has previously interacted with.

**How It Works**:

1. **Product Embedding Generation**:
   - Use Sentence-BERT (`all-MiniLM-L6-v2`) to convert product text to 384-dimensional vectors
   - Input: Product name + description + category + brand
   - Output: Normalized embedding vector

2. **User Profile Computation**:
   - Aggregate embeddings of products the user has interacted with
   - Use weighted average based on interaction type (purchase > cart > view)
   
   ```
   User Profile = Σ(weight_i × embedding_i) / Σ(weight_i)
   
   Weights:
   - view: 1.0
   - click: 2.0
   - cart: 3.0
   - purchase: 5.0
   - favorite: 4.0
   ```

3. **Similarity Scoring**:
   - Compute cosine similarity between user profile and candidate products
   - Higher similarity = more relevant recommendation
   
   ```
   similarity(a, b) = (a · b) / (||a|| × ||b||)
   ```

**Advantages**:
- Works for new products immediately (no cold start for items)
- Explainable (similar to products you liked)
- No need for other users' data

**Limitations**:
- Limited discovery (recommends similar items only)
- Cold start for new users

### 3.3 Layer B: Collaborative Filtering (Neural Collaborative Filtering)

**Purpose**: Learn patterns from user behavior across the platform.

**Architecture**: Neural Collaborative Filtering (NCF) combines:
1. **Generalized Matrix Factorization (GMF)**: Linear interactions
2. **Multi-Layer Perceptron (MLP)**: Non-linear interactions

```
        User ID                    Item ID
           │                          │
           ▼                          ▼
    ┌──────────────┐           ┌──────────────┐
    │ GMF Embedding│           │ GMF Embedding│
    │   (64 dim)   │           │   (64 dim)   │
    └──────┬───────┘           └──────┬───────┘
           │                          │
           └──────────┬───────────────┘
                      │
                      ▼
              Element-wise Product
                      │
                      │
    ┌──────────────┐  │  ┌──────────────┐
    │ MLP Embedding│  │  │ MLP Embedding│
    │   (64 dim)   │  │  │   (64 dim)   │
    └──────┬───────┘  │  └──────┬───────┘
           │          │         │
           └────┬─────┘         │
                │               │
                ▼               │
           Concatenate──────────┘
                │
                ▼
        ┌─────────────┐
        │ Dense (128) │ + ReLU + Dropout
        └──────┬──────┘
               │
        ┌──────┴──────┐
        │ Dense (64)  │ + ReLU + Dropout
        └──────┬──────┘
               │
        ┌──────┴──────┐
        │ Dense (32)  │ + ReLU + Dropout
        └──────┬──────┘
               │
               ▼
    Concatenate (GMF + MLP outputs)
               │
               ▼
        ┌─────────────┐
        │ Dense (1)   │ + Sigmoid
        └──────┬──────┘
               │
               ▼
        Predicted Score [0, 1]
```

**Mathematical Formulation**:
```
GMF path:    φ_GMF = p_u ⊙ q_i
MLP path:    φ_MLP = MLP(concat(p_u, q_i))
Output:      ŷ_ui = σ(h^T × concat(φ_GMF, φ_MLP))

Where:
- p_u = user embedding
- q_i = item embedding
- ⊙ = element-wise product
- σ = sigmoid activation
- h = learned weights
```

**Training**:
- Loss function: Binary Cross-Entropy
- Optimizer: Adam (lr=0.001)
- Negative sampling: 4 negatives per positive
- Epochs: 10 with early stopping

**Advantages**:
- Captures complex user-item interactions
- Can discover unexpected recommendations
- Leverages collective user behavior

**Limitations**:
- Cold start for new users and items
- Requires significant interaction data

### 3.4 Layer C: Hybrid Ensemble

**Purpose**: Combine all signals into a final recommendation score.

**Scoring Formula**:
```
Final_Score(user, item) = 
    α × Content_Score +
    β × Collaborative_Score +
    γ × Popularity_Score +
    δ × Freshness_Score

Where α + β + γ + δ = 1.0
```

**Component Scores**:

| Component | Formula | Range |
|-----------|---------|-------|
| Content | cosine_similarity(user_profile, item_embedding) | [0, 1] |
| Collaborative | NCF_prediction(user, item) | [0, 1] |
| Popularity | log(interaction_count + 1) / max_log | [0, 1] |
| Freshness | exp(-λ × days_since_created) | [0, 1] |

**Dynamic Weight Adjustment** (Cold Start Handling):

| User Activity Level | α (Content) | β (Collab) | γ (Popularity) | δ (Freshness) |
|--------------------|-------------|------------|----------------|---------------|
| New user (<5 interactions) | 0.40 | 0.10 | 0.35 | 0.15 |
| Warming up (5-20) | 0.35 | 0.25 | 0.25 | 0.15 |
| Active (>20) | 0.30 | 0.45 | 0.15 | 0.10 |

**Reason for Dynamic Weights**:
- New users: Limited interaction data, rely on content similarity and general popularity
- Active users: Rich interaction history enables better collaborative filtering

---

## 4. Database Design

### 4.1 PostgreSQL Schema

#### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id VARCHAR(255) UNIQUE NOT NULL,  -- ID from Auth service
    email VARCHAR(255),
    preferences JSONB DEFAULT '{}',  -- Category preferences, etc.
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Products Table
```sql
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id VARCHAR(255) UNIQUE NOT NULL,  -- ID from Product service
    name VARCHAR(500) NOT NULL,
    description TEXT,
    category VARCHAR(255),
    subcategory VARCHAR(255),
    brand VARCHAR(255),
    price DECIMAL(10, 2),
    attributes JSONB DEFAULT '{}',  -- Color, size, etc.
    embedding_id BIGINT,  -- Reference to Milvus vector
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_brand ON products(brand);
```

#### Interactions Table
```sql
CREATE TABLE interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    interaction_type VARCHAR(50) NOT NULL,  -- view, click, cart, purchase, etc.
    weight FLOAT DEFAULT 1.0,  -- Computed based on type
    metadata JSONB DEFAULT '{}',
    session_id VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_interactions ON interactions(user_id, created_at DESC);
CREATE INDEX idx_product_interactions ON interactions(product_id, created_at DESC);
```

#### Recommendation History Table
```sql
CREATE TABLE recommendation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_ids VARCHAR[] NOT NULL,  -- Array of recommended product IDs
    scores FLOAT[],  -- Corresponding scores
    context VARCHAR(100) DEFAULT 'home',  -- home, cart, product_page
    model_version VARCHAR(50),
    algorithm VARCHAR(50),  -- hybrid, content_based, etc.
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Feedback Table
```sql
CREATE TABLE feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    recommendation_id UUID REFERENCES recommendation_history(id),
    feedback_type VARCHAR(50) NOT NULL,  -- clicked, dismissed, purchased
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    position INTEGER,  -- Position in recommendation list
    context JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### ML Models Table
```sql
CREATE TABLE ml_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,  -- collaborative_filtering, content_based
    version VARCHAR(50) NOT NULL,
    model_type VARCHAR(50) NOT NULL,
    artifact_path VARCHAR(500),  -- S3/MinIO path
    metrics JSONB DEFAULT '{}',  -- MAP@10, NDCG@10, etc.
    hyperparameters JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(name, version)
);
```

### 4.2 Milvus Collections (Vector Database)

#### Product Embeddings Collection
```python
collection_name = "product_embeddings"

fields = [
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True, auto_id=True),
    FieldSchema(name="product_id", dtype=DataType.VARCHAR, max_length=255),
    FieldSchema(name="embedding", dtype=DataType.FLOAT_VECTOR, dim=384),
    FieldSchema(name="category", dtype=DataType.VARCHAR, max_length=255),
]

index_params = {
    "index_type": "IVF_FLAT",
    "metric_type": "IP",  # Inner Product (for normalized vectors = cosine similarity)
    "params": {"nlist": 1024}
}
```

#### User Embeddings Collection
```python
collection_name = "user_embeddings"

fields = [
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True, auto_id=True),
    FieldSchema(name="user_id", dtype=DataType.VARCHAR, max_length=255),
    FieldSchema(name="embedding", dtype=DataType.FLOAT_VECTOR, dim=384),
]
```

### 4.3 Redis Keys Structure

```
# User recommendations cache (TTL: 1 hour)
recommendations:{user_id}:{context} → JSON {products, model_version, timestamp}

# Similar products cache (TTL: 24 hours)
similar:{product_id} → JSON [{product_id, score}]

# Trending products (TTL: 30-60 minutes)
trending:global → List [product_id, product_id, ...]
trending:category:{category_name} → List [product_id, ...]

# User features (TTL: 24 hours)
user_features:{user_id} → JSON {preferences, interaction_counts, last_categories}

# Product features (TTL: 12 hours)
product_features:{product_id} → JSON {view_count, purchase_count, avg_rating}
```

---

## 5. API Specification

### 5.1 Endpoint Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/recommendations/user/{userId}` | Personalized recommendations |
| GET | `/api/v1/recommendations/product/{productId}` | Similar products |
| GET | `/api/v1/trending` | Trending products |
| POST | `/api/v1/feedback` | Log user feedback |
| POST | `/api/v1/events` | Ingest interaction events |
| GET | `/health` | Health check |
| GET | `/ready` | Readiness check |
| GET | `/metrics` | Prometheus metrics |

### 5.2 GET /api/v1/recommendations/user/{userId}

**Purpose**: Get personalized product recommendations for a user.

**Request**:
```http
GET /api/v1/recommendations/user/user_abc123?limit=10&context=home&exclude=prod_001,prod_002
Authorization: Bearer <jwt_token>
X-Request-ID: req_xyz789
```

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| limit | integer | 10 | Number of recommendations (1-100) |
| context | string | home | Context: home, cart, product_page |
| exclude | string[] | [] | Product IDs to exclude |
| include_metadata | boolean | true | Include product details |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "user_id": "user_abc123",
    "recommendations": [
      {
        "product_id": "prod_456",
        "score": 0.9523,
        "reason": "Similar to your interests",
        "position": 1,
        "metadata": {
          "name": "Wireless Bluetooth Headphones",
          "price": 79.99,
          "category": "Electronics",
          "image_url": "https://..."
        }
      },
      {
        "product_id": "prod_789",
        "score": 0.8912,
        "reason": "Popular with similar users",
        "position": 2,
        "metadata": {
          "name": "Smart Watch Pro",
          "price": 299.99,
          "category": "Electronics"
        }
      }
    ],
    "model_version": "1.0.0",
    "algorithm": "hybrid"
  },
  "meta": {
    "request_id": "req_xyz789",
    "latency_ms": 45.2
  }
}
```

**Recommendation Reasons**:
| Score Source | Reason Text |
|--------------|-------------|
| Content > 0.6 | "Similar to your interests" |
| Collaborative > 0.6 | "Popular with similar users" |
| Popularity > 0.7 | "Trending now" |
| Created < 7 days | "New arrival" |
| Default | "Recommended for you" |

### 5.3 GET /api/v1/recommendations/product/{productId}

**Purpose**: Get products similar to a given product (for "Similar Items" section).

**Request**:
```http
GET /api/v1/recommendations/product/prod_123?limit=8
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "product_id": "prod_123",
    "similar_products": [
      {
        "product_id": "prod_456",
        "score": 0.9234,
        "metadata": {
          "name": "Similar Product A",
          "price": 59.99,
          "category": "Electronics"
        }
      }
    ],
    "algorithm": "content_based"
  }
}
```

### 5.4 GET /api/v1/trending

**Purpose**: Get trending products based on recent interactions.

**Request**:
```http
GET /api/v1/trending?period=24h&category=Electronics&limit=20
```

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| period | string | 24h | Time window: 1h, 6h, 12h, 24h, 7d, 30d |
| category | string | null | Filter by category |
| limit | integer | 20 | Number of products (1-100) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "period": "24h",
    "category": "Electronics",
    "products": [
      {
        "product_id": "prod_trending1",
        "trend_score": 0.98,
        "interaction_count": 1523,
        "metadata": {
          "name": "Hot Item",
          "price": 99.99
        }
      }
    ]
  }
}
```

### 5.5 POST /api/v1/events

**Purpose**: Ingest user interaction events for model training.

**Request**:
```http
POST /api/v1/events
Content-Type: application/json

{
  "events": [
    {
      "user_id": "user_abc123",
      "product_id": "prod_456",
      "event_type": "view",
      "timestamp": "2024-01-15T10:30:00Z",
      "metadata": {
        "source": "search",
        "session_id": "sess_123",
        "device": "mobile",
        "page": "search_results",
        "position": 3
      }
    },
    {
      "user_id": "user_abc123",
      "product_id": "prod_456",
      "event_type": "cart",
      "timestamp": "2024-01-15T10:32:00Z"
    }
  ]
}
```

**Event Types**:
| Type | Weight | Description |
|------|--------|-------------|
| view | 1.0 | User viewed product |
| click | 2.0 | User clicked on product |
| cart | 3.0 | Added to cart |
| purchase | 5.0 | Completed purchase |
| favorite | 4.0 | Added to favorites |
| search | 0.5 | Appeared in search |
| remove_cart | -1.0 | Removed from cart |
| unfavorite | -2.0 | Removed from favorites |

**Response** (202 Accepted):
```json
{
  "success": true,
  "data": {
    "events_accepted": 2,
    "events_rejected": 0,
    "batch_id": "batch_abc123",
    "processing_time_ms": 15.3
  }
}
```

### 5.6 POST /api/v1/feedback

**Purpose**: Log feedback on recommendations for model improvement.

**Request**:
```http
POST /api/v1/feedback
Content-Type: application/json

{
  "user_id": "user_abc123",
  "product_id": "prod_456",
  "feedback_type": "clicked",
  "recommendation_id": "rec_xyz789",
  "rating": 4,
  "context": {
    "position": 3,
    "page": "home",
    "recommendation_reason": "Similar to your interests"
  }
}
```

**Feedback Types**:
- `clicked` - User clicked the recommendation
- `dismissed` - User explicitly dismissed
- `purchased` - User purchased the item
- `rated` - User provided a rating
- `shared` - User shared the product
- `saved` - User saved for later

---

## 6. Data Pipeline

### 6.1 Event Flow Diagram

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│  Product        │      │  Order          │      │  Client         │
│  Service        │      │  Service        │      │  Applications   │
└────────┬────────┘      └────────┬────────┘      └────────┬────────┘
         │                        │                        │
         │ product.created        │ order.completed        │ POST /events
         │ product.updated        │                        │
         ▼                        ▼                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         Apache Kafka                                 │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────────┐   │
│  │ product.created │ │ order.completed │ │ user.interaction    │   │
│  │ product.updated │ │                 │ │                     │   │
│  └────────┬────────┘ └────────┬────────┘ └──────────┬──────────┘   │
└───────────┼───────────────────┼─────────────────────┼───────────────┘
            │                   │                     │
            ▼                   ▼                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Celery Workers                                │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    Event Processing                          │   │
│  │  - Parse event                                               │   │
│  │  - Validate & enrich                                         │   │
│  │  - Store in PostgreSQL                                       │   │
│  │  - Invalidate cache                                          │   │
│  │  - Trigger embedding update (if new product)                 │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────────────────┐
│  ┌───────────────┐     ┌───────────────┐     ┌───────────────┐     │
│  │  PostgreSQL   │     │    Redis      │     │    Milvus     │     │
│  │  - Users      │     │  - Cache      │     │  - Product    │     │
│  │  - Products   │     │  - Features   │     │    Embeddings │     │
│  │  - Interactions│     │  - Trending   │     │  - User       │     │
│  │  - Feedback   │     │               │     │    Embeddings │     │
│  └───────────────┘     └───────────────┘     └───────────────┘     │
└─────────────────────────────────────────────────────────────────────┘
```

### 6.2 Kafka Topics

| Topic | Producer | Consumer | Purpose |
|-------|----------|----------|---------|
| `product.created` | Product Service | Recommendation Worker | New product → generate embedding |
| `product.updated` | Product Service | Recommendation Worker | Update embedding |
| `order.completed` | Order Service | Recommendation Worker | Log purchase interaction |
| `user.interaction` | Client Apps | Recommendation Worker | View, click, cart events |

### 6.3 Event Processing Flow

```
1. Event Received (Kafka/API)
        │
        ▼
2. Validate Event Schema
        │
        ├── Invalid → Log error, reject
        │
        ▼
3. Get/Create User & Product
        │
        ▼
4. Calculate Interaction Weight
        │ (view=1, click=2, cart=3, purchase=5)
        │
        ▼
5. Store in PostgreSQL
        │ (interactions table)
        │
        ▼
6. Invalidate User's Cache
        │ (Redis: recommendations:{user_id}:*)
        │
        ▼
7. Update Trending Counts
        │ (Redis: sorted set operations)
        │
        ▼
8. Return Success
```

---

## 7. Training Pipeline

### 7.1 Scheduled Training Tasks

| Task | Frequency | Duration | Description |
|------|-----------|----------|-------------|
| Update Trending Cache | Every 30 min | ~1 min | Refresh trending products |
| Update Missing Embeddings | Every hour | ~5 min | Generate embeddings for new products |
| Update Popularity Scores | Every 2 hours | ~2 min | Recalculate popularity |
| Retrain Content Model | Daily 2 AM | ~30 min | Regenerate all embeddings |
| Retrain Collaborative Model | Weekly Sunday 3 AM | ~2-4 hours | Full NCF retraining |

### 7.2 NCF Training Pipeline

```
1. Data Extraction (PostgreSQL)
   │
   │  SELECT user_id, product_id, SUM(weight) as score
   │  FROM interactions
   │  WHERE created_at > NOW() - INTERVAL '90 days'
   │  GROUP BY user_id, product_id
   │
   ▼
2. Build User/Item Mappings
   │
   │  user_to_idx: {user_id: 0, 1, 2, ...}
   │  item_to_idx: {product_id: 0, 1, 2, ...}
   │
   ▼
3. Prepare Dataset
   │
   │  - Positive samples: (user, item, 1)
   │  - Negative samples: (user, random_item, 0) × 4
   │
   ▼
4. Initialize NCF Model
   │
   │  - User embeddings: 64 dim
   │  - Item embeddings: 64 dim
   │  - MLP layers: [128, 64, 32]
   │
   ▼
5. Training Loop
   │
   │  for epoch in range(10):
   │      for batch in dataloader:
   │          predictions = model(users, items)
   │          loss = BCE(predictions, labels)
   │          loss.backward()
   │          optimizer.step()
   │      
   │      # Validation
   │      if val_loss < best_val_loss:
   │          save_checkpoint()
   │      else:
   │          patience += 1
   │          if patience >= 3:
   │              early_stop()
   │
   ▼
6. Save Model
   │
   │  - Local: /models/ncf_20240115_030000.pt
   │  - S3/MinIO: ml-models/collaborative_filtering/20240115_030000.pt
   │
   ▼
7. Update Active Model
   │
   │  - Load new model into memory
   │  - Update ml_models table (is_active = true)
   │  - Invalidate all recommendation caches
```

### 7.3 Evaluation Metrics

| Metric | Formula | Target |
|--------|---------|--------|
| **Precision@K** | (Relevant ∩ Recommended@K) / K | > 0.20 |
| **Recall@K** | (Relevant ∩ Recommended@K) / \|Relevant\| | > 0.30 |
| **MAP** | Mean of Average Precision per user | > 0.15 |
| **NDCG@K** | DCG@K / Ideal DCG@K | > 0.40 |
| **Hit Rate@K** | 1 if any hit in top K, else 0 | > 0.70 |
| **Coverage** | Unique items recommended / Total items | > 0.60 |

---

## 8. Caching Strategy

### 8.1 Cache Layers

```
Request → Redis Cache (L1) → Milvus Vector Search (L2) → PostgreSQL (L3)
```

### 8.2 Cache Policies

| Data Type | TTL | Invalidation Trigger |
|-----------|-----|----------------------|
| User Recommendations | 1 hour | New interaction |
| Similar Products | 24 hours | Product update |
| Trending Products | 30-60 min | Scheduled refresh |
| User Features | 24 hours | Profile update |
| Product Features | 12 hours | New interactions |

### 8.3 Cache Hit Flow

```
GET /recommendations/user/{userId}
        │
        ▼
┌─────────────────────────────────────┐
│ Check Redis: recommendations:{id}:home │
└─────────────────────────────────────┘
        │
        ├── Cache Hit → Return cached data
        │
        ▼ Cache Miss
┌─────────────────────────────────────┐
│ Generate Recommendations            │
│ 1. Load user interactions           │
│ 2. Get candidate products           │
│ 3. Score with hybrid model          │
│ 4. Rank and select top-K            │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│ Store in Redis (TTL: 1 hour)        │
└─────────────────────────────────────┘
        │
        ▼
      Return
```

---

## 9. Deployment

### 9.1 Docker Services

| Service | Image | Ports | Purpose |
|---------|-------|-------|---------|
| recommendation-api | Custom | 8000 | FastAPI server |
| recommendation-worker | Custom | - | Celery workers |
| recommendation-beat | Custom | - | Celery scheduler |
| postgres | postgres:15 | 5432 | Database |
| redis | redis:7 | 6379 | Cache |
| milvus-standalone | milvusdb/milvus:2.3 | 19530 | Vector DB |
| minio | minio/minio | 9000, 9001 | Model storage |
| zookeeper | confluentinc/cp-zookeeper | 2181 | Kafka dependency |
| kafka | confluentinc/cp-kafka | 9092 | Event streaming |
| prometheus | prom/prometheus | 9090 | Metrics |
| grafana | grafana/grafana | 3000 | Dashboards |

### 9.2 Quick Start

```bash
# Clone and navigate
cd recommendation_sys

# Copy environment file
cp .env.example .env

# Start core services
docker-compose up -d

# Wait for services to be ready (~30 seconds)
sleep 30

# Run database migrations
docker-compose exec recommendation-api alembic upgrade head

# Seed sample data
docker-compose exec recommendation-api python scripts/seed_data.py --users 100 --products 500

# Train initial models
docker-compose exec recommendation-api python scripts/train_models.py --model all

# Access API documentation
open http://localhost:8000/docs
```

### 9.3 Health Checks

```bash
# API health
curl http://localhost:8000/health
# Returns: {"status": "healthy", "service": "recommendation-service", "version": "1.0.0"}

# Readiness (all dependencies)
curl http://localhost:8000/ready
# Returns: {"ready": true, "checks": {"database": true, "redis": true, "milvus": true}}

# Prometheus metrics
curl http://localhost:8000/metrics
```

---

## 10. Integration Patterns

### 10.1 Home Page Integration

```
User lands on home page
        │
        ▼
Frontend calls: GET /api/v1/recommendations/user/{userId}
        │
        ▼
API Gateway → Auth Service (validate JWT)
        │
        ▼
Auth Service → Recommendation Service (with user_id)
        │
        ▼
Recommendation Service:
  1. Check Redis cache
  2. If miss, generate recommendations
  3. Call Product Service for full details
  4. Return enriched recommendations
        │
        ▼
Frontend displays personalized product grid
```

### 10.2 Product Page "Similar Products"

```
User views product page
        │
        ▼
Frontend calls: GET /api/v1/recommendations/product/{productId}
        │
        ▼
Recommendation Service:
  1. Check Redis cache
  2. If miss, get product embedding from Milvus
  3. Vector similarity search
  4. Enrich with Product Service data
  5. Cache and return
        │
        ▼
Frontend displays "Customers also viewed" section
```

### 10.3 Cart Page "Complementary Products"

```
User views cart
        │
        ▼
Frontend calls: GET /api/v1/recommendations/user/{userId}?context=cart
        │
        ▼
Recommendation Service:
  1. Get cart items from request or session
  2. Exclude cart items from candidates
  3. Use cart items as additional preference signal
  4. Return complementary products
        │
        ▼
Frontend displays "Complete your order" section
```

---

## 11. Code Structure

### 11.1 Directory Layout

```
recommendation_sys/
├── main.py                          # FastAPI app entry point
├── requirements.txt                 # Python dependencies
├── Dockerfile                       # Multi-stage Docker build
├── docker-compose.yml               # Service orchestration
├── alembic.ini                      # Migration config
├── .env.example                     # Environment template
├── .gitignore                       # Git ignore rules
│
├── src/
│   ├── __init__.py
│   │
│   ├── api/                         # HTTP Layer
│   │   ├── __init__.py
│   │   ├── dependencies.py          # Dependency injection
│   │   ├── middleware.py            # Request logging, metrics
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py            # API routing
│   │       ├── recommendations.py   # /recommendations endpoints
│   │       ├── trending.py          # /trending endpoint
│   │       ├── feedback.py          # /feedback endpoint
│   │       └── events.py            # /events endpoint
│   │
│   ├── core/                        # Core Configuration
│   │   ├── __init__.py
│   │   ├── config.py                # Pydantic settings
│   │   ├── logging.py               # Structured logging (structlog)
│   │   └── exceptions.py            # Custom exception classes
│   │
│   ├── models/                      # Database Models (SQLAlchemy)
│   │   ├── __init__.py
│   │   ├── database.py              # Engine, session, Base
│   │   ├── user.py                  # User model
│   │   ├── product.py               # Product model
│   │   ├── interaction.py           # Interaction model
│   │   └── feedback.py              # Feedback, RecommendationHistory, MLModel
│   │
│   ├── schemas/                     # Pydantic Schemas (Request/Response)
│   │   ├── __init__.py
│   │   ├── common.py                # Base responses, pagination
│   │   ├── recommendation.py        # Recommendation schemas
│   │   ├── feedback.py              # Feedback schemas
│   │   └── event.py                 # Event schemas
│   │
│   ├── repositories/                # Data Access Layer
│   │   ├── __init__.py
│   │   ├── base.py                  # Generic CRUD operations
│   │   ├── user_repository.py
│   │   ├── product_repository.py
│   │   ├── interaction_repository.py
│   │   └── recommendation_repository.py
│   │
│   ├── services/                    # Business Logic Layer
│   │   ├── __init__.py
│   │   ├── recommendation_service.py  # Main orchestration
│   │   ├── trending_service.py        # Trending computation
│   │   ├── event_service.py           # Event processing
│   │   └── cache_service.py           # Cache operations
│   │
│   ├── ml/                          # Machine Learning
│   │   ├── __init__.py
│   │   ├── embeddings/
│   │   │   ├── __init__.py
│   │   │   ├── text_embedder.py     # Sentence-BERT wrapper
│   │   │   └── product_embedder.py  # Product embedding generator
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── content_based.py     # Content-based filtering
│   │   │   ├── ncf_model.py         # Neural Collaborative Filtering
│   │   │   └── hybrid_model.py      # Hybrid ensemble
│   │   ├── training/
│   │   │   ├── __init__.py
│   │   │   ├── data_loader.py       # Training data preparation
│   │   │   ├── trainer.py           # NCF trainer
│   │   │   └── evaluator.py         # Metrics computation
│   │   └── inference/
│   │       ├── __init__.py
│   │       ├── predictor.py         # High-level inference
│   │       └── model_loader.py      # Model loading utilities
│   │
│   ├── workers/                     # Background Tasks
│   │   ├── __init__.py
│   │   ├── celery_app.py            # Celery configuration
│   │   └── tasks/
│   │       ├── __init__.py
│   │       ├── event_processing.py  # Event/trending tasks
│   │       ├── embedding_update.py  # Embedding generation
│   │       └── model_training.py    # Model retraining
│   │
│   └── integrations/                # External Service Clients
│       ├── __init__.py
│       ├── redis_client.py          # Redis async client
│       ├── milvus_client.py         # Milvus vector DB client
│       └── s3_client.py             # MinIO/S3 client
│
├── scripts/
│   ├── train_models.py              # Manual training trigger
│   ├── seed_data.py                 # Generate sample data
│   └── evaluate_models.py           # Compute evaluation metrics
│
├── alembic/
│   ├── env.py                       # Migration environment
│   ├── script.py.mako               # Template
│   └── versions/
│       └── 001_initial_migration.py
│
├── tests/
│   ├── conftest.py                  # Pytest fixtures
│   └── test_api.py                  # API tests
│
└── monitoring/
    └── prometheus/
        └── prometheus.yml           # Scrape configuration
```

### 11.2 Key Classes and Their Responsibilities

| Class | File | Responsibility |
|-------|------|----------------|
| `Settings` | config.py | Load and validate environment variables |
| `User`, `Product`, `Interaction` | models/*.py | SQLAlchemy ORM models |
| `BaseRepository` | repositories/base.py | Generic CRUD operations |
| `RecommendationService` | services/recommendation_service.py | Orchestrate recommendation flow |
| `TextEmbedder` | ml/embeddings/text_embedder.py | Generate text embeddings |
| `NCFModel` | ml/models/ncf_model.py | Neural collaborative filtering |
| `HybridRecommendationModel` | ml/models/hybrid_model.py | Combine all signals |
| `NCFTrainer` | ml/training/trainer.py | Train NCF model |
| `MilvusClient` | integrations/milvus_client.py | Vector similarity search |
| `RedisClient` | integrations/redis_client.py | Caching operations |

---

## 12. Current System Status

> **Last Updated**: December 2024

### 12.1 Deployment Status

| Component | Status | Details |
|-----------|--------|---------|
| API Server | ✅ Running | Port 8000, all endpoints operational |
| PostgreSQL | ✅ Connected | 324+ users, 1500+ products, 15000+ interactions |
| Redis Cache | ✅ Connected | Caching enabled |
| Milvus Vector DB | ✅ Available | Product embeddings stored |
| Celery Workers | ⏸️ Optional | Not required for basic operation |
| Kafka | 🔜 Pending | Configured, waiting for other services |

### 12.2 API Endpoints Verified

```
✅ GET  /health                                → Health check
✅ GET  /ready                                 → Readiness with dependencies
✅ GET  /api/v1/recommendations/user/{id}      → User recommendations
✅ GET  /api/v1/recommendations/product/{id}   → Similar products
✅ GET  /api/v1/trending                       → Trending products
✅ POST /api/v1/events                         → Event ingestion
✅ POST /api/v1/feedback                       → Feedback logging
```

---

## 13. ML Training Strategy: Why We Don't Train Now

### 13.1 Current Situation

We are using **mock/synthetic data** for development and testing. This section explains why model training should be **deferred** until we have real production data.

### 13.2 Why NOT to Train Models Now

#### Reason 1: Mock Data Has No Real Patterns

| Data Type | Current State | Problem |
|-----------|---------------|---------|
| Users | Randomly generated | No real behavior patterns |
| Products | Template-based | Limited variety |
| Interactions | Random assignments | No meaningful correlations |

**Training on fake data = Learning fake patterns = Wrong recommendations**

The collaborative filtering model (NCF) learns by finding:
- Users with similar behavior → recommend what similar users liked
- Products often bought together → suggest complementary items

With random mock data:
- There are **no real "similar users"** - they're all randomly generated
- There are **no real "bought together" patterns** - it's noise
- The model would **memorize noise** instead of learning useful patterns

#### Reason 2: The System Works Without Training

The hybrid model is designed to work immediately:

| Component | Requires Training? | Status |
|-----------|-------------------|--------|
| Content-Based (Sentence-BERT) | ❌ No | ✅ Works with pre-trained embeddings |
| Popularity/Trending | ❌ No | ✅ Works by counting interactions |
| Freshness Boost | ❌ No | ✅ Works with product creation dates |
| Collaborative Filtering | ✅ Yes | ⏸️ Uses defaults (will improve with real data) |

#### Reason 3: Cold Start Handling is Built-In

The hybrid model automatically adjusts weights based on user activity:

```
New User (< 5 interactions):
├── Content-Based:   40%  ← High (product similarity)
├── Collaborative:   10%  ← Low (not enough data)
├── Popularity:      35%  ← High (what's trending)
└── Freshness:       15%  ← Moderate (new products)

Active User (> 20 interactions):
├── Content-Based:   30%
├── Collaborative:   45%  ← High (learned preferences)
├── Popularity:      15%
└── Freshness:       10%
```

### 13.3 When TO Train Models

Train the collaborative filtering model when:

| Criterion | Minimum | Ideal |
|-----------|---------|-------|
| Real users | 100+ | 1,000+ |
| Real products | 50+ | 500+ |
| Real interactions | 1,000+ | 50,000+ |
| Average interactions per user | 5+ | 20+ |
| Time collecting data | 2+ weeks | 1+ month |
| A/B testing ready | ✅ Required | - |

### 13.4 Training Workflow (For Future Reference)

```
1. Collect Real Data (2+ weeks of production usage)
         ↓
2. Verify Data Quality
   - SELECT COUNT(*) FROM interactions WHERE interaction_type='purchase';
   - Check users with 5+ interactions
         ↓
3. Run Training Script
   - python scripts/train_models.py --model collaborative
         ↓
4. Evaluate Model
   - python scripts/evaluate_models.py
   - Check Precision@10, Recall@10, NDCG@10
         ↓
5. A/B Test
   - Compare old vs new model
   - Measure CTR, conversion rate
         ↓
6. Deploy if Metrics Improve
```

### 13.5 What the Team Should Focus On Now

| Priority | Task | Reason |
|----------|------|--------|
| 1️⃣ | Test API endpoints | Ensure all integrations work |
| 2️⃣ | Integrate with Auth Service | Enable user authentication |
| 3️⃣ | Integrate with Product Service | Sync real product catalog |
| 4️⃣ | Integrate with Order Service | Capture purchase events |
| 5️⃣ | Set up Kafka | Enable event streaming |
| 6️⃣ | Deploy to staging | Start collecting real interactions |
| 🔜 | Train models | After 2+ weeks of real data |

---

## 14. Integration Readiness

### 14.1 Integration Status

| Integration Point | Ready | Notes |
|-------------------|-------|-------|
| REST API | ✅ | All endpoints tested |
| Event Ingestion | ✅ | POST /events accepts all types |
| Feedback Loop | ✅ | POST /feedback for quality metrics |
| Health Checks | ✅ | /health and /ready for load balancers |
| OpenAPI Spec | ✅ | /openapi.json for client generation |
| Docker | ✅ | Ready for container orchestration |
| Kafka | 🔜 | Configured, needs Kafka cluster |
| Auth Validation | 🔜 | Configured, needs Auth Service |

### 14.2 How Other Services Should Connect

#### From Frontend/API Gateway:
```javascript
// Get recommendations for logged-in user
GET http://recommendation-service:8000/api/v1/recommendations/user/{user_id}?limit=10

// Response
{
  "recommendations": [
    {"product_id": "prod_123", "score": 0.95, "reason": "Similar to your interests"},
    ...
  ]
}
```

#### From Order Service (on purchase):
```python
# After order completion
requests.post(
    "http://recommendation-service:8000/api/v1/events",
    json={
        "events": [{
            "user_id": order.user_id,
            "product_id": item.product_id,
            "event_type": "purchase"
        } for item in order.items]
    }
)
```

#### From Product Service (on new product):
```python
# After creating new product
requests.post(
    "http://recommendation-service:8000/api/v1/events",
    json={
        "events": [{
            "user_id": "system",
            "product_id": new_product.id,
            "event_type": "product_created",
            "metadata": {
                "name": new_product.name,
                "category": new_product.category
            }
        }]
    }
)
```

### 14.3 Environment Variables for Integration

```env
# Configure in .env for service communication
AUTH_SERVICE_URL=http://auth-service:8000
PRODUCT_SERVICE_URL=http://product-service:8000
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
```

---

## Summary

This Intelligent Recommendation System Microservice provides:

1. **Personalized Recommendations** using a 3-layer ML approach (Content + Collaborative + Popularity)
2. **Real-Time API** with sub-100ms response times (cached)
3. **Scalable Architecture** with async processing and message queues
4. **Cold Start Handling** - works immediately without training
5. **Integration Ready** with existing e-commerce microservices

### Current Action Items

| For | Action | Status |
|-----|--------|--------|
| **Development Team** | Test all API endpoints via Swagger UI | ✅ Ready |
| **DevOps** | Deploy Docker containers to staging | ✅ Ready |
| **Backend Team** | Integrate event streaming from services | 🔜 Next |
| **Data Team** | Wait for real data before training | ⏸️ Pending |

### Key Files for Team Members

| Topic | File |
|-------|------|
| Quick Start | `docs/QUICKSTART_STANDALONE.md` |
| ML Training Strategy | `docs/ML_TRAINING_STRATEGY.md` |
| Integration Guide | `docs/INTEGRATION_GUIDE.md` |
| API Specification | `http://localhost:8000/docs` (Swagger UI) |

---

*The recommendation system is production-ready for integration. Model training will enhance it further when real user data is available.*

