# Product Service - Technical Report

## Overview
The **Product Service** manages the product catalog including CRUD operations, categories, search, and inventory. Built with **Flask** and **PostgreSQL**.

---

## Architecture

```mermaid
graph TD
    A[Client] -->|REST API| B[Product Backend]
    B -->|SQLAlchemy| C[(PostgreSQL)]
    B -->|Sync Events| D[Recommendation Service]
```

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| Framework | Flask (Python 3.11) |
| Database | PostgreSQL 15 |
| ORM | SQLAlchemy |
| Serialization | Marshmallow |
| Image Handling | Picsum Photos (placeholder) |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/products` | List all products (paginated) |
| `GET` | `/products/{id}` | Get single product |
| `GET` | `/products/categories` | List all categories |
| `GET` | `/products/search?q=` | Search products |
| `POST` | `/products` | Create product (admin) |
| `PUT` | `/products/{id}` | Update product (admin) |
| `DELETE` | `/products/{id}` | Delete product (admin) |

---

## Database Schema

### Products Table
```sql
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    brand VARCHAR(100),
    image_url VARCHAR(500),
    stock_quantity INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER  -- User ID who created
);
```

---

## Product Categories
Current categories in the system:
- Electronics
- Clothing
- Food
- Sports
- Home & Garden
- Books
- Toys
- Beauty

---

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `limit` | int | Max results (default: 20) |
| `offset` | int | Pagination offset |
| `category` | string | Filter by category |
| `min_price` | float | Minimum price filter |
| `max_price` | float | Maximum price filter |
| `sort` | string | Sort field (price, name) |

---

## Sample Response

```json
{
  "data": [
    {
      "id": 1,
      "name": "Wool Sweater V-Neck",
      "description": "Premium quality wool sweater",
      "price": 89.99,
      "category": "Clothing",
      "brand": "FashionBrand",
      "image_url": "https://picsum.photos/seed/1/400/400",
      "stock_quantity": 50,
      "is_active": true,
      "created_at": "2025-12-25T10:00:00Z"
    }
  ],
  "total": 430,
  "page": 1,
  "pages": 22
}
```

---

## Kubernetes Deployment

| Resource | Value |
|----------|-------|
| Replicas | 3 |
| Image | `product-backend:latest` |
| Port | 5000 |
| Database | `product-db:5432` |

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection
- `FLASK_ENV` - Environment (production)

---

## File Structure
```
ecommerce-platform-product-service/
├── app/
│   ├── __init__.py       # Flask app factory
│   ├── models.py         # SQLAlchemy models
│   ├── routes.py         # API routes
│   ├── schemas.py        # Marshmallow schemas
│   └── config.py         # Configuration
├── Dockerfile
└── requirements.txt
```

---

## Integration Points
- **Recommendation Service**: Products sync via `/admin/sync-products` endpoint
- **Order Service**: Product ID reference for order items
- **Frontend**: Product catalog display and search

---

## Key Features
- ✅ Full CRUD operations for products
- ✅ Category-based filtering
- ✅ Full-text search capability
- ✅ Price range filtering
- ✅ Pagination support
- ✅ Admin-only write operations
- ✅ Product ownership tracking (created_by)

