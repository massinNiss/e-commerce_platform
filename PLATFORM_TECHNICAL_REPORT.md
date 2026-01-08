# E-Commerce Platform - Detailed Technical Report

## Report Date: 2025-12-25

---

## 1. Cluster Overview

| Property | Value |
|----------|-------|
| **Cluster Name** | docker-desktop |
| **Kubernetes Version** | v1.31.1 |
| **Container Runtime** | containerd://1.7.18 |
| **OS** | Debian GNU/Linux 12 (bookworm) |
| **Kernel** | 6.6.87.2-microsoft-standard-WSL2 |
| **Total Nodes** | 1 (desktop-worker2) |
| **Total Pods** | 15 |
| **Total Services** | 16 |
| **Total Ingress Routes** | 10 |

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              NGINX Ingress Controller                            │
│                          (Port 80 → Cluster Services)                           │
└──────────────────────────────┬──────────────────────────────────────────────────┘
                               │
       ┌───────────────────────┼───────────────────────┐
       │                       │                       │
       ▼                       ▼                       ▼
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│  Frontend   │         │   Backend   │         │     ML      │
│  Service    │         │  Services   │         │   Service   │
└─────────────┘         └─────────────┘         └─────────────┘
       │                       │                       │
       │              ┌────────┴────────┐              │
       │              │                 │              │
       ▼              ▼                 ▼              ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│   React     │ │  Product    │ │   Auth      │ │ Recommend.  │
│   App       │ │  Backend    │ │  Backend    │ │  Backend    │
│  (nginx)    │ │  (Node.js)  │ │ (FastAPI)   │ │ (FastAPI)   │
└─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘
                      │               │               │
                      ▼               ▼               ▼
               ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
               │  MySQL      │ │ PostgreSQL  │ │ PostgreSQL  │
               │  product-db │ │   auth-db   │ │ recommend-db│
               └─────────────┘ └─────────────┘ └─────────────┘
```

---

## 3. Services Detail

### 3.1 Frontend Service

| Property | Value |
|----------|-------|
| **Name** | unified-frontend |
| **Image** | unified-frontend:v3 |
| **Port** | 80 |
| **Technology** | React + Vite + NGINX |
| **Replicas** | 1 |

**Key Functionalities:**
- Product catalog display (1000+ products)
- User authentication (login/register)
- Shopping cart management
- Order placement
- Smart product recommendations display
- Category filtering and search
- Responsive design with modern UI

---

### 3.2 Product Service

| Property | Value |
|----------|-------|
| **Name** | product-backend |
| **Image** | product-backend:v3 |
| **Internal Port** | 5000 |
| **Technology** | Node.js + Express + Sequelize |
| **Database** | MySQL (product-db) |
| **Replicas** | 1 |

**Key Functionalities:**
- CRUD operations for products
- Product search and filtering
- Category management
- Pagination support (limit/offset)
- Swagger API documentation (`/api-docs`)

**API Endpoints:**
| Method | Path | Description |
|--------|------|-------------|
| GET | /products | List all products |
| GET | /products/:id | Get single product |
| POST | /products | Create product |
| PUT | /products/:id | Update product |
| DELETE | /products/:id | Delete product |

---

### 3.3 Authentication Service

| Property | Value |
|----------|-------|
| **Name** | auth-backend |
| **Image** | auth-backend:v2 |
| **Internal Port** | 8000 |
| **Technology** | Python + FastAPI |
| **Database** | PostgreSQL (auth-db) |
| **Replicas** | 1 |

**Key Functionalities:**
- User registration and login
- JWT token generation and validation
- Password hashing (bcrypt)
- User profile management
- Admin user management
- Message/inbox system

**API Endpoints:**
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/v1/login/access-token | User login |
| POST | /api/v1/users/signup | User registration |
| GET | /api/v1/users/me | Get current user |
| GET | /api/v1/messages/ | Get inbox messages |

---

### 3.4 Order Service

| Property | Value |
|----------|-------|
| **Name** | order-backend |
| **Image** | order-backend:v2 |
| **Internal Port** | 8000 |
| **Technology** | Python + FastAPI |
| **Database** | PostgreSQL (order-db) |
| **Replicas** | 1 |

**Key Functionalities:**
- Order creation and management
- Order history tracking
- Order status updates
- Multi-item orders support
- User-specific order retrieval

---

### 3.5 Payment Service

| Property | Value |
|----------|-------|
| **Name** | payment-backend |
| **Image** | payment-backend:v2 |
| **Internal Port** | 8000 |
| **Technology** | Python + FastAPI + Poetry |
| **Database** | PostgreSQL (payment-db) |
| **Replicas** | 1 |

**Key Functionalities:**
- Payment processing
- Payment method management
- Transaction history
- Payment validation

---

### 3.6 ML Recommendation Service

| Property | Value |
|----------|-------|
| **Name** | recommendation-backend |
| **Image** | recommendation-backend:v15 |
| **Internal Port** | 8000 |
| **Technology** | Python + FastAPI + PyTorch |
| **Database** | PostgreSQL (recommendation-db) |
| **Vector DB** | Milvus |
| **Cache** | Redis |
| **Object Storage** | MinIO |
| **Replicas** | 1 |

**Key Functionalities:**
- **Content-Based Filtering**: Uses SBERT (all-MiniLM-L6-v2) to generate 384-dimensional embeddings for product text
- **Collaborative Filtering**: Neural Collaborative Filtering (NCF) model trained on user interactions
- **Hybrid Recommendations**: Combines both approaches for personalized suggestions
- **Vector Search**: Milvus for efficient similarity search
- **Event Tracking**: User interaction logging (views, clicks, purchases)
- **Smart Badges**: Trending, bestseller detection

**API Endpoints:**
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/v1/recommendations/user/:id | User recommendations |
| GET | /api/v1/recommendations/product/:id | Similar products |
| GET | /api/v1/trending/ | Trending products |
| POST | /api/v1/events/ | Track user events |
| POST | /api/v1/admin/generate-embeddings | Generate SBERT embeddings |
| POST | /api/v1/admin/train-ncf-model | Train NCF model |
| GET | /api/v1/admin/ml-status | Check ML pipeline status |

**ML Pipeline Status:**
| Component | Status |
|-----------|--------|
| Milvus Connected | ✅ |
| Product Embeddings | 500 stored |
| NCF Trained | ✅ |
| NCF Users | 1 |
| NCF Items | 27 |

---

## 4. Database Services

| Service | Type | Port | Storage |
|---------|------|------|---------|
| product-db | MySQL 8.0 | 3306 | 1Gi PVC |
| auth-db | PostgreSQL 15 | 5432 | 1Gi PVC |
| order-db | PostgreSQL 15 | 5432 | 1Gi PVC |
| payment-db | PostgreSQL 15 | 5432 | 1Gi PVC |
| recommendation-db | PostgreSQL 16 | 5432 | 1Gi PVC |

---

## 5. Supporting Services (ML Stack)

| Service | Purpose | Port |
|---------|---------|------|
| recommendation-milvus | Vector database for embeddings | 19530, 9091 |
| recommendation-redis | Caching layer | 6379 |
| recommendation-etcd | Milvus metadata store | 2379 |
| recommendation-minio | Object storage for models | 9000, 9001 |

---

## 6. Ingress Configuration

All traffic enters through NGINX Ingress Controller and is routed based on path:

| Ingress Name | Path Pattern | Backend Service | Port |
|--------------|--------------|-----------------|------|
| frontend-ingress | / | unified-frontend | 80 |
| product-ingress | /api/products/* | product-backend | 5000 |
| auth-ingress | /api/auth/* | auth-backend | 8000 |
| orders-ingress | /api/orders/* | order-backend | 8000 |
| payment-ingress | /api/payments/* | payment-backend | 8000 |
| recommendation-ingress | /api/recommendations/user/* | recommendation-backend | 8000 |
| recommendation-ingress | /api/recommendations/product/* | recommendation-backend | 8000 |
| recommendation-admin-ingress | /api/recommendations/admin/* | recommendation-backend | 8000 |
| recommendation-trending-ingress | /api/recommendations/trending/* | recommendation-backend | 8000 |
| recommendation-events-ingress | /api/recommendations/events/* | recommendation-backend | 8000 |

---

## 7. Pod Summary

| Pod Name | Status | Restarts | Node |
|----------|--------|----------|------|
| unified-frontend-* | Running | 0 | desktop-worker2 |
| product-backend-* | Running | 0 | desktop-worker2 |
| product-db-* | Running | 0 | desktop-worker2 |
| auth-backend-* | Running | 0 | desktop-worker2 |
| auth-db-* | Running | 0 | desktop-worker2 |
| order-backend-* | Running | 0 | desktop-worker2 |
| order-db-* | Running | 0 | desktop-worker2 |
| payment-backend-* | Running | 0 | desktop-worker2 |
| payment-db-* | Running | 0 | desktop-worker2 |
| recommendation-backend-* | Running | 0 | desktop-worker2 |
| recommendation-db-* | Running | 0 | desktop-worker2 |
| recommendation-milvus-* | Running | 0 | desktop-worker2 |
| recommendation-redis-* | Running | 0 | desktop-worker2 |
| recommendation-etcd-* | Running | 0 | desktop-worker2 |
| recommendation-minio-* | Running | 0 | desktop-worker2 |

**Total: 15 Pods Running**

---

## 8. Service Communication Flow

```
User Browser (http://localhost)
        │
        ▼
┌─────────────────────────────┐
│  NGINX Ingress Controller   │  ← Port-forward: 80:80
│  (ingress-nginx namespace)  │
└─────────────────────────────┘
        │
        ├─── / ──────────────────────► unified-frontend:80
        │
        ├─── /api/products/* ────────► product-backend:5000 ──► product-db:3306
        │
        ├─── /api/auth/* ────────────► auth-backend:8000 ──────► auth-db:5432
        │
        ├─── /api/orders/* ──────────► order-backend:8000 ─────► order-db:5432
        │
        ├─── /api/payments/* ────────► payment-backend:8000 ───► payment-db:5432
        │
        └─── /api/recommendations/* ─► recommendation-backend:8000
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    ▼                         ▼                         ▼
            recommendation-db:5432    recommendation-milvus:19530  recommendation-redis:6379
                                              │
                                    recommendation-etcd:2379
                                    recommendation-minio:9000
```

---

## 9. Data Flow for ML Recommendations

1. **Product Sync**: Products from `product-db` are synced to `recommendation-db`
2. **Embedding Generation**: SBERT model converts product text → 384-dim vectors
3. **Vector Storage**: Embeddings indexed in Milvus for fast similarity search
4. **User Interactions**: Events (views, clicks, purchases) stored in PostgreSQL
5. **NCF Training**: Neural network trained on interaction data
6. **Recommendation**: Hybrid model combines content + collaborative scores

---

## 10. Key Statistics

| Metric | Value |
|--------|-------|
| Total Products | 1,006 |
| Products with Embeddings | 500 |
| User Interactions | 83 |
| Trained Users | 1 |
| Trained Items | 27 |
| NCF Epochs | 20 |
| NCF Final Loss | 0.672 |
| Content-Based Latency | ~46ms |
| Hybrid Recommendation Latency | ~0.78ms (cached) |

---

## 11. Technology Stack Summary

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Lucide Icons |
| Backend (Product) | Node.js, Express, Sequelize |
| Backend (Auth/Order/Payment) | Python 3.11, FastAPI, SQLAlchemy |
| Backend (ML) | Python 3.11, FastAPI, PyTorch |
| ML Models | SBERT (all-MiniLM-L6-v2), NCF |
| Databases | MySQL 8.0, PostgreSQL 15/16 |
| Vector DB | Milvus 2.x |
| Cache | Redis |
| Object Storage | MinIO |
| Container Runtime | Docker, containerd |
| Orchestration | Kubernetes 1.31.1 |
| Ingress | NGINX Ingress Controller |

---

## 12. Files Changed in This Session

| File | Change |
|------|--------|
| `TEAMMATE_SETUP_GUIDE.md` | Added setup instructions |
| `scripts/automate_onboarding.py` | New automation script |
| `ecommerce-platform-recommandation-system/src/api/v1/admin.py` | NCF training fix |
| `ecommerce-platform-recommandation-system/.dockerignore` | Docker optimization |
| `unified-frontend/src/pages/ProductsPage.jsx` | Dynamic product loading |
| `kubernetes/recommendation.yaml` | Image v15 |
| `kubernetes/ingress.yaml` | Route configuration |
| `ecommerce-platform-feature-product-service/product-service/server.js` | Removed alter:true |

---

*Report generated on 2025-12-25 00:33 UTC*
