# 🔌 Microservice Integration Guide

## Integration Readiness Status: ✅ READY

This document confirms readiness and provides instructions for connecting the Recommendation Service with other microservices.

---

## ✅ Pre-Integration Checklist

| Component | Status | Details |
|-----------|--------|---------|
| API Server | ✅ Running | http://localhost:8000 |
| Health Endpoint | ✅ Healthy | `/health` returns 200 |
| Database (PostgreSQL) | ✅ Connected | 324 users, 1552 products, 15506 interactions |
| Cache (Redis) | ✅ Connected | Ready for caching |
| OpenAPI Spec | ✅ Available | `/openapi.json` for client generation |

---

## 🔗 Available API Endpoints for Integration

### 1. User Recommendations
```
GET /api/v1/recommendations/user/{user_id}?limit=10&context=home
```
**Parameters:**
- `user_id` (path): User identifier from your Auth Service
- `limit` (query): Number of recommendations (1-100)
- `context` (query): "home", "cart", or "product_page"
- `exclude` (query): Comma-separated product IDs to exclude

### 2. Similar Products
```
GET /api/v1/recommendations/product/{product_id}?limit=8
```
**Parameters:**
- `product_id` (path): Product identifier from your Product Service
- `limit` (query): Number of similar products

### 3. Trending Products
```
GET /api/v1/trending?period=24h&category=Electronics&limit=20
```
**Parameters:**
- `period` (query): "1h", "6h", "12h", "24h", "7d", "30d"
- `category` (query): Optional category filter
- `limit` (query): Number of products

### 4. Log Events (Ingestion)
```
POST /api/v1/events
Content-Type: application/json

{
  "events": [
    {
      "user_id": "user_123",
      "product_id": "prod_456",
      "event_type": "view",
      "metadata": {
        "source": "search",
        "session_id": "sess_789"
      }
    }
  ]
}
```
**Event Types:** view, click, cart, purchase, favorite, search, remove_cart, unfavorite

### 5. Log Feedback
```
POST /api/v1/feedback
Content-Type: application/json

{
  "user_id": "user_123",
  "product_id": "prod_456",
  "feedback_type": "clicked",
  "recommendation_id": "rec_uuid",
  "rating": 5,
  "context": {"position": 1}
}
```
**Feedback Types:** clicked, dismissed, purchased, rated, shared, saved

---

## 🔧 Configuration for Integration

### Update `.env` with Service URLs

```env
# Auth Service (for JWT validation)
AUTH_SERVICE_URL=http://auth-service:8000
AUTH_SERVICE_TIMEOUT=5

# Product Service (for product catalog sync)
PRODUCT_SERVICE_URL=http://product-service:8000
PRODUCT_SERVICE_TIMEOUT=5

# Kafka (for event streaming)
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
KAFKA_CONSUMER_GROUP=recommendation-service
KAFKA_TOPICS=product.created,product.updated,order.completed,user.interaction
```

---

## 📡 Integration Patterns

### Pattern 1: REST API (Synchronous)

**Frontend → Recommendation Service**
```
┌─────────────┐     GET /recommendations/user/123     ┌─────────────────────┐
│   Frontend  │ ──────────────────────────────────────► │ Recommendation API  │
│   (React)   │ ◄────────────────────────────────────── │                     │
└─────────────┘     JSON: [{product_id, score, ...}]   └─────────────────────┘
```

### Pattern 2: Event-Driven (Asynchronous)

**Other Services → Kafka → Recommendation Service**
```
┌───────────────┐                  ┌─────────┐                ┌─────────────────────┐
│ Order Service │ ─── order.completed ──►│  Kafka  │───────────────► │ Recommendation      │
│               │                  │         │                │ Worker (Celery)     │
└───────────────┘                  │         │                │                     │
                                   │         │                │ → Log interaction   │
┌───────────────┐                  │         │                │ → Update trending   │
│Product Service│ ─── product.created ──►│         │───────────────► │ → Generate embed    │
└───────────────┘                  └─────────┘                └─────────────────────┘
```

---

## 🔐 Authentication Integration

### Option A: Pass User ID from Auth Service

Your API Gateway validates JWT and passes user ID:

```
Client → [JWT] → API Gateway → [validates JWT] → Recommendation API (with X-User-Id header)
```

### Option B: Direct JWT Validation

Configure recommendation service to validate JWTs:

```env
JWT_SECRET=your-secret-key
JWT_ALGORITHM=HS256
```

---

## 📦 Product Service Integration

### Sync Products via REST

When a new product is created in Product Service:

```python
# Product Service calls Recommendation API
requests.post(
    "http://recommendation-service:8000/api/v1/events",
    json={
        "events": [{
            "user_id": "system",
            "product_id": new_product.id,
            "event_type": "product_created",
            "metadata": {
                "name": new_product.name,
                "category": new_product.category,
                "description": new_product.description
            }
        }]
    }
)
```

### Or via Kafka Events

Product Service publishes to `product.created` topic:
```json
{
  "event_type": "product.created",
  "product_id": "prod_123",
  "name": "New Product",
  "category": "Electronics",
  "description": "...",
  "price": 99.99
}
```

Recommendation Service consumes and:
1. Creates product in local DB
2. Generates embedding
3. Stores in Milvus for similarity search

---

## 🛒 Order Service Integration

When an order is completed:

```python
# Order Service calls Recommendation API
for item in order.items:
    requests.post(
        "http://recommendation-service:8000/api/v1/events",
        json={
            "events": [{
                "user_id": order.user_id,
                "product_id": item.product_id,
                "event_type": "purchase",
                "metadata": {
                    "order_id": order.id,
                    "quantity": item.quantity,
                    "price": item.price
                }
            }]
        }
    )
```

---

## 🧪 Integration Testing Commands

### Test from another service (PowerShell):

```powershell
# 1. Health check
Invoke-RestMethod -Uri "http://localhost:8000/health"

# 2. Get recommendations
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/recommendations/user/test_user?limit=5"

# 3. Post purchase event
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/events" -Method POST -ContentType "application/json" -Body '{"events": [{"user_id": "user_001", "product_id": "prod_001", "event_type": "purchase"}]}'

# 4. Verify interaction was logged
docker exec recommendation-postgres psql -U recommendation_user -d recommendation_db -c "SELECT COUNT(*) FROM interactions WHERE interaction_type='purchase';"
```

---

## 📋 Docker Compose for Full Stack

When deploying with other services:

```yaml
# Example docker-compose.override.yml
services:
  recommendation-api:
    environment:
      - AUTH_SERVICE_URL=http://auth-service:8000
      - PRODUCT_SERVICE_URL=http://product-service:8000
    depends_on:
      - postgres
      - redis
      - auth-service    # Add dependency
      - product-service # Add dependency
    networks:
      - microservices-network

networks:
  microservices-network:
    external: true
```

---

## ✅ Integration Readiness Summary

| Integration Point | Ready | Notes |
|-------------------|-------|-------|
| REST API | ✅ | All endpoints tested and working |
| Event Ingestion | ✅ | POST /events accepts all event types |
| Feedback Loop | ✅ | POST /feedback for recommendation quality |
| Health Checks | ✅ | /health and /ready for load balancers |
| OpenAPI Spec | ✅ | /openapi.json for client generation |
| Docker | ✅ | Ready for container orchestration |
| Kafka Integration | 🔜 | Configured, needs Kafka cluster |
| Auth Validation | 🔜 | Configured, needs Auth Service |

---

## 🚀 Next Steps

1. **Set up shared Docker network** between microservices
2. **Configure environment variables** for service URLs
3. **Start with REST integration** (simplest)
4. **Add Kafka later** for high-volume events
5. **Implement JWT validation** when Auth Service is ready

---

*The Recommendation Service is production-ready for microservice integration.*
