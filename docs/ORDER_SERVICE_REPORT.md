# Order Service - Technical Report

## Overview
The **Order Service** manages customer orders, order items, status tracking, and order history. Built with **FastAPI** and **PostgreSQL**.

---

## Architecture

```mermaid
graph TD
    A[Client] -->|REST API| B[Order Backend]
    B -->|SQLAlchemy| C[(PostgreSQL)]
    B -->|Status Update| D[Payment Service]
```

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| Framework | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 |
| ORM | SQLAlchemy (Async) |
| Validation | Pydantic v2 |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/orders/` | Get user's orders |
| `GET` | `/api/v1/orders/all` | Get all orders (admin) |
| `GET` | `/api/v1/orders/{id}` | Get single order |
| `POST` | `/api/v1/orders/` | Create new order |
| `POST` | `/api/v1/orders/{id}/cancel` | Cancel order |

---

## Database Schema

### Orders Table
```sql
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    shipping_amount DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending',
    payment_status VARCHAR(50) DEFAULT 'pending',
    shipping_address JSON,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Order Items Table
```sql
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    product_id VARCHAR(100) NOT NULL,
    product_name VARCHAR(255),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    product_metadata JSON
);
```

---

## Order Status Flow

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid: Payment Success
    pending --> cancelled: User Cancels
    paid --> processing: Admin Confirms
    processing --> shipped: Shipped
    shipped --> delivered: Delivered
    paid --> refunded: Refund Issued
```

### Valid Statuses
- `pending` - Order created, awaiting payment
- `paid` - Payment completed
- `processing` - Preparing for shipment
- `shipped` - In transit
- `delivered` - Order completed
- `cancelled` - Cancelled by user
- `refunded` - Payment refunded

---

## Create Order Request

```json
{
  "user_id": 1,
  "total_amount": 129.99,
  "tax_amount": 10.40,
  "shipping_amount": 0,
  "status": "paid",
  "payment_status": "completed",
  "items": [
    {
      "product_id": "123",
      "product_name": "Wool Sweater",
      "quantity": 2,
      "unit_price": 59.99,
      "subtotal": 119.98,
      "product_metadata": {}
    }
  ]
}
```

---

## Kubernetes Deployment

| Resource | Value |
|----------|-------|
| Replicas | 3 |
| Image | `order-backend:latest` |
| Port | 8000 |
| Database | `order-db:5432` |

---

## File Structure
```
ecommerce-platform-order-service/
├── app/
│   ├── main.py           # FastAPI app
│   ├── api/
│   │   └── v1/
│   │       └── orders.py # Order endpoints
│   ├── models.py         # SQLAlchemy models
│   ├── schemas.py        # Pydantic schemas
│   └── database.py       # DB config
├── Dockerfile
└── requirements.txt
```

---

## Key Features
- ✅ Order creation with multiple items
- ✅ Order history per user
- ✅ Order status tracking
- ✅ Admin order management
- ✅ Order cancellation
- ✅ X-User-ID header authentication

