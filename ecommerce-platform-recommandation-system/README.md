# Intelligent Recommendation System Microservice

A production-grade recommendation engine for e-commerce platforms, featuring content-based filtering, collaborative filtering, and hybrid recommendation algorithms.

## Features

- 🎯 **Personalized Recommendations**: User-specific product suggestions
- 🔄 **Similar Products**: Content-based product similarity
- 📈 **Trending Products**: Real-time trending analysis
- 🤖 **ML Models**: Content-based, Collaborative Filtering (NCF), and Hybrid
- ⚡ **High Performance**: Redis caching, async processing
- 📊 **Vector Search**: Milvus integration for similarity search
- 🔌 **Event-Driven**: Kafka integration for real-time data ingestion

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   API Gateway   │────▶│  FastAPI Server │────▶│  Redis Cache    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │                        │
                               ▼                        │
                        ┌─────────────────┐            │
                        │   PostgreSQL    │◀───────────┘
                        └─────────────────┘
                               │
                               ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Kafka       │────▶│ Celery Workers  │────▶│     Milvus      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Python 3.11+
- 8GB+ RAM recommended

### Running with Docker

```bash
# Clone and navigate to project
cd recommendation_sys

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f recommendation-api

# Run database migrations
docker-compose exec recommendation-api alembic upgrade head

# Seed sample data
docker-compose exec recommendation-api python scripts/seed_data.py
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/recommendations/user/{userId}` | GET | Get personalized recommendations |
| `/api/v1/recommendations/product/{productId}` | GET | Get similar products |
| `/api/v1/trending` | GET | Get trending products |
| `/api/v1/feedback` | POST | Submit recommendation feedback |
| `/api/v1/events` | POST | Ingest user interaction events |
| `/health` | GET | Health check |
| `/docs` | GET | OpenAPI documentation |

### Environment Variables

See `.env.example` for all configuration options.

## Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
.\venv\Scripts\activate   # Windows

# Install dependencies
pip install -r requirements.txt

# Run locally
uvicorn main:app --reload --port 8000
```

## ML Models

### Content-Based Filtering
- Sentence-BERT embeddings for product descriptions
- Cosine similarity in vector space
- Category and brand feature encoding

### Collaborative Filtering (Neural Collaborative Filtering)
- User and item embeddings
- GMF + MLP architecture
- Binary cross-entropy loss

### Hybrid Engine
- Weighted combination of content and collaborative scores
- Dynamic weight adjustment based on user activity
- Popularity and freshness factors

## License

MIT License
