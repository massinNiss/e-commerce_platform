# E-Commerce Platform - Comprehensive System Report

## Executive Summary
A full-stack microservices-based e-commerce platform with **AI-powered recommendations**, deployed on **Kubernetes**. The system features 5 backend services, a React frontend, and ML-powered personalization using hybrid recommendation algorithms.

---

## System Architecture Overview

```mermaid
graph TB
    subgraph Client Layer
        Browser[Web Browser]
    end
    
    subgraph Ingress
        NGINX[NGINX Ingress Controller]
    end
    
    subgraph Frontend
        React[React Frontend<br>Modern UI with real-time features]
    end
    
    subgraph API Gateway Layer
        Auth[Auth Service<br>JWT Authentication]
        Product[Product Service<br>Catalog Management]
        Order[Order Service<br>Order Processing]
        Payment[Payment Service<br>Payment Processing]
        Reco[Recommendation Service<br>ML Personalization]
    end
    
    subgraph Data Layer
        DB1[(Auth DB)]
        DB2[(Product DB)]
        DB3[(Order DB)]
        DB4[(Payment DB)]
        DB5[(Reco DB)]
    end
    
    subgraph ML Infrastructure
        Milvus[(Milvus Vector DB)]
        Redis[(Redis Cache)]
    end
    
    Browser --> NGINX
    NGINX --> React
    NGINX --> Auth
    NGINX --> Product
    NGINX --> Order
    NGINX --> Payment
    NGINX --> Reco
    
    Auth --> DB1
    Product --> DB2
    Order --> DB3
    Payment --> DB4
    Reco --> DB5
    Reco --> Milvus
    Reco --> Redis
```

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, Vite, CSS Variables, Lucide Icons |
| **Backend** | FastAPI (Python), Flask (Python) |
| **Databases** | PostgreSQL 15, Redis 7, Milvus 2.3.3 |
| **ML/AI** | PyTorch, SBERT, sentence-transformers |
| **Infrastructure** | Kubernetes (Kind), Docker, NGINX Ingress |
| **Authentication** | JWT (OAuth2 Password Flow) |

---

## Microservices Summary

| Service | Technology | Port | Key Features |
|---------|------------|------|--------------|
| **Auth** | FastAPI | 8000 | JWT auth, user management, messaging |
| **Product** | Flask | 5000 | CRUD, search, categories |
| **Order** | FastAPI | 8000 | Order lifecycle, status tracking |
| **Payment** | FastAPI | 8000 | Processing, refunds, email notifications |
| **Recommendation** | FastAPI | 8000 | Hybrid ML, real-time personalization |
| **Frontend** | React | 80 | SPA, responsive design |

---

## ML Recommendation System

### Model Architecture

```mermaid
graph LR
    subgraph Input
        UI[User Interactions]
        PI[Product Data]
    end
    
    subgraph Models
        CB[Content-Based<br>SBERT Embeddings]
        CF[Collaborative<br>NCF Deep Learning]
        POP[Popularity<br>Trending Analytics]
        FRESH[Freshness<br>New Products Boost]
    end
    
    subgraph Output
        HYB[Hybrid Scorer]
        REC[Personalized<br>Recommendations]
    end
    
    UI --> CB
    UI --> CF
    PI --> CB
    PI --> POP
    PI --> FRESH
    
    CB --> HYB
    CF --> HYB
    POP --> HYB
    FRESH --> HYB
    HYB --> REC
```

### Key ML Features
- **860 product embeddings** in Milvus
- **239 user interactions** tracked
- **Auto-training** when 50+ interactions
- **Dynamic weights** based on user activity
- **Category diversity** in results

### Recommendation Badges
| Badge | Trigger |
|-------|---------|
| Based on your interest in X | Category affinity |
| Similar to viewed items | Content similarity |
| Popular with similar shoppers | Collaborative signal |
| Trending now | High popularity |
| New arrival | Product < 7 days old |

---

## Kubernetes Deployment

### Cluster Details
| Property | Value |
|----------|-------|
| Name | magic-box |
| Nodes | 4 (1 control-plane + 3 workers) |
| Kubernetes | v1.31.1 |
| Ingress | NGINX |

### Deployment Scale
| Resource Type | Count |
|---------------|-------|
| Backend Replicas | 3 each |
| Frontend Replicas | 2 |
| Database Pods | 5 |
| ML Infrastructure | 4 |
| **Total Pods** | ~25 |

---

## API Endpoints Summary

### Auth Service (`/api/auth/`)
- Login, Register, Profile, Password Recovery

### Product Service (`/api/products/`)
- List, Search, Categories, CRUD

### Order Service (`/api/orders/`)
- Create, List, Cancel, Status

### Payment Service (`/api/payments/`)
- Process, History, Refund

### Recommendation Service (`/api/recommendations/`)
- User Recommendations, Similar Products, Trending, Events

---

## Data Statistics

| Metric | Value |
|--------|-------|
| Products | 430 |
| Users | 10+ |
| Product Embeddings | 860 |
| User Interactions | 239 |
| Orders | Multiple |
| Payments | 40+ |

---

## Key Technical Decisions

1. **Microservices Architecture**
   - Independent scaling and deployment
   - Technology-agnostic per service
   - Failure isolation

2. **Kubernetes on Kind**
   - Portable local development
   - Production-like environment
   - Easy team onboarding

3. **Hybrid ML Recommendations**
   - Cold-start handling
   - Real-time personalization
   - Explainable badges

4. **Vector Database (Milvus)**
   - Fast similarity search
   - Scalable embeddings storage
   - GPU acceleration ready

5. **Separate Databases**
   - Data isolation
   - Independent scaling
   - Service autonomy

---

## System Health

| Component | Status |
|-----------|--------|
| Auth Service | ✅ Running (3 replicas) |
| Product Service | ✅ Running (3 replicas) |
| Order Service | ✅ Running (3 replicas) |
| Payment Service | ✅ Running (3 replicas) |
| Recommendation Service | ✅ Running (3 replicas) |
| Frontend | ✅ Running (2 replicas) |
| Milvus | ✅ Connected (860 embeddings) |
| All Databases | ✅ Healthy |

---

## Recent Fixes Applied

| Issue | Fix |
|-------|-----|
| Payment timeout | Added 5s email timeout |
| Missing product names | Synced products + embeddings |
| ML stats showing 0 | Added Milvus flush() |
| Auto-training 404 | Fixed internal API URL |

---

## File Structure

```
ecommerce-platform/
├── kubernetes/                 # K8s manifests
│   ├── auth.yaml
│   ├── product.yaml
│   ├── order.yaml
│   ├── payment.yaml
│   ├── recommendation.yaml
│   ├── frontend.yaml
│   └── ingress.yaml
├── ecommerce-platform-auth-service/
├── ecommerce-platform-product-service/
├── ecommerce-platform-order-service/
├── ecommerce-platform-feature-payment-service/
├── ecommerce-platform-recommandation-system/
├── unified-frontend/
├── scripts/
│   └── seed_data.py           # Data seeding script
├── kind-config.yaml           # Cluster config
└── README.md                  # Setup guide
```

---

## Getting Started

### Quick Setup
```bash
# 1. Create cluster
kind create cluster --name magic-box --config kind-config.yaml

# 2. Deploy services
kubectl apply -f kubernetes/

# 3. Install ingress
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml

# 4. Access application
open http://localhost
```

### Seed Data
```bash
python scripts/seed_data.py
```

---

## Conclusion

This e-commerce platform demonstrates a modern microservices architecture with:
- **5 independent backend services**
- **AI-powered recommendations** using hybrid ML
- **Kubernetes orchestration** for scalability
- **Real-time personalization** with event tracking
- **Production-ready patterns** (auth, caching, logging)

The system is designed for extensibility, allowing easy addition of new services and ML models.

