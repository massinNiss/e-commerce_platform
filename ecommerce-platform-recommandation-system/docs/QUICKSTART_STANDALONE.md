# 🚀 Quick Start Guide: Standalone Testing

This guide shows how to test the Recommendation System **without** other microservices (Auth, Product, Order, Payment).

---

## Prerequisites

- **Python 3.11+**
- **Docker & Docker Compose**
- **Git**

---

## Step 1: Start Infrastructure

```bash
cd recommendation_sys

# Start PostgreSQL, Redis, and Milvus only
docker-compose up -d postgres redis milvus-standalone etcd minio

# Wait for services to be ready (~30 seconds)
sleep 30

# Check services are running
docker-compose ps
```

---

## Step 2: Set Up Python Environment

```bash
# Create virtual environment
python -m venv venv

# Activate (Windows)
.\venv\Scripts\activate

# Activate (Linux/Mac)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

---

## Step 3: Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# The defaults should work for Docker setup
# Edit .env if you need to change any settings
```

---

## Step 4: Initialize Database

```bash
# Run migrations
alembic upgrade head
```

---

## Step 5: Seed Mock Data

```bash
# Create sample users, products, and interactions
python scripts/seed_data.py --users 100 --products 500 --interactions 5000
```

This creates:
- ✅ 100 test users with preferences
- ✅ 500 products across 14 categories
- ✅ 5000 user-product interactions
- ✅ Product embeddings in Milvus

---

## Step 6: Start the API Server

```bash
# Start FastAPI server
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

---

## Step 7: Test the API

### Open Swagger UI (Recommended)
Open your browser to: **http://localhost:8000/docs**

This is the easiest way to test all endpoints interactively!

### Using PowerShell (Windows)

```powershell
# Health check
Invoke-RestMethod -Uri "http://localhost:8000/health"

# Get recommendations for a user
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/recommendations/user/user_001?limit=5"

# Get trending products
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/trending?period=24h&limit=10"

# Get similar products
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/recommendations/product/prod_001?limit=5"

# Post interaction events
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/events" -Method POST -ContentType "application/json" -Body '{"events": [{"user_id": "user_001", "product_id": "prod_001", "event_type": "view"}]}'

# Post feedback
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/feedback" -Method POST -ContentType "application/json" -Body '{"user_id": "user_001", "product_id": "prod_001", "feedback_type": "clicked"}'
```

### Using curl (Linux/Mac/Git Bash)

```bash
# Health check
curl http://localhost:8000/health

# Get recommendations for a user
curl "http://localhost:8000/api/v1/recommendations/user/user_001?limit=5"

# Get trending products
curl "http://localhost:8000/api/v1/trending?period=24h&limit=10"

# Get similar products
curl "http://localhost:8000/api/v1/recommendations/product/prod_001?limit=5"

# Post interaction events
curl -X POST http://localhost:8000/api/v1/events \
  -H "Content-Type: application/json" \
  -d '{"events": [{"user_id": "user_001", "product_id": "prod_001", "event_type": "view"}]}'

# Post feedback
curl -X POST http://localhost:8000/api/v1/feedback \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user_001", "product_id": "prod_001", "feedback_type": "clicked"}'
```

---

## Step 8: Run Standalone Tests

```bash
# Run the automated test script
python scripts/test_standalone.py
```

---

## Optional: Train ML Models

```bash
# Train collaborative filtering model
python scripts/train_models.py --model collaborative

# Train all models
python scripts/train_models.py --model all
```

---

## Optional: Start Background Workers

```bash
# In a new terminal, start Celery worker
celery -A src.workers.celery_app worker --loglevel=info

# In another terminal, start Celery beat (scheduler)
celery -A src.workers.celery_app beat --loglevel=info
```

---

## Quick Test Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Health check |
| `GET /ready` | Readiness with all dependencies |
| `GET /docs` | Swagger UI |
| `GET /api/v1/recommendations/user/{id}` | User recommendations |
| `GET /api/v1/recommendations/product/{id}` | Similar products |
| `GET /api/v1/trending` | Trending products |
| `POST /api/v1/events` | Log interactions |
| `POST /api/v1/feedback` | Log feedback |

---

## Troubleshooting

### PostgreSQL connection error
```bash
# Check if container is running
docker-compose ps postgres

# View logs
docker-compose logs postgres
```

### Redis connection error
```bash
docker-compose ps redis
docker-compose logs redis
```

### Milvus connection error
```bash
docker-compose ps milvus-standalone
docker-compose logs milvus-standalone
```

### Reset everything
```bash
# Stop all containers
docker-compose down -v

# Start fresh
docker-compose up -d postgres redis milvus-standalone etcd minio
alembic upgrade head
python scripts/seed_data.py
```

---

## What's Working Without Other Microservices?

| Feature | Status | Notes |
|---------|--------|-------|
| User Recommendations | ✅ Works | Uses mock user data |
| Similar Products | ✅ Works | Uses product embeddings |
| Trending Products | ✅ Works | Based on mock interactions |
| Event Ingestion | ✅ Works | Stores in PostgreSQL |
| Feedback Logging | ✅ Works | Stores in PostgreSQL |
| ML Training | ✅ Works | Uses mock data |
| Caching | ✅ Works | Redis stores results |
| Vector Search | ✅ Works | Milvus similarity search |

---

## Next Steps: Integrating with Real Microservices

When you're ready to integrate with Auth, Product, and Order services:

1. Update `.env` with real service URLs:
   ```
   AUTH_SERVICE_URL=http://auth-service:8001
   PRODUCT_SERVICE_URL=http://product-service:8002
   ```

2. Configure Kafka topics for event streaming
3. Set up proper JWT validation
4. Replace mock data with real product catalog

---

**You're all set! 🎉**

The recommendation service is now running standalone with mock data.
