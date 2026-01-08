# Payment Service - Technical Report

## Overview
The **Payment Service** handles payment processing, transaction management, email confirmations, and refunds. Built with **FastAPI** and **PostgreSQL**.

---

## Architecture

```mermaid
graph TD
    A[Client] -->|REST API| B[Payment Backend]
    B -->|SQLAlchemy| C[(PostgreSQL)]
    B -->|Mock| D[Payment Gateway]
    B -->|SMTP| E[Email Service]
```

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| Framework | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 |
| ORM | SQLAlchemy (Async) |
| Email | FastAPI-Mail (SMTP) |
| Gateway | Mock Gateway (Stripe-like) |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/payments/` | Process new payment |
| `GET` | `/payments/{id}` | Get payment details |
| `GET` | `/payments/user/{user_id}` | Get user's payments |
| `POST` | `/payments/{id}/refund` | Refund payment |

---

## Database Schema

### Payments Table
```sql
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(100) NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD',
    status VARCHAR(50) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Transactions Table
```sql
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    payment_id INTEGER REFERENCES payments(id),
    gateway_transaction_id VARCHAR(255),
    type VARCHAR(50),  -- 'CHARGE' or 'REFUND'
    amount DECIMAL(10,2),
    status VARCHAR(50),
    raw_response TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Refunds Table
```sql
CREATE TABLE refunds (
    id SERIAL PRIMARY KEY,
    payment_id INTEGER REFERENCES payments(id),
    amount DECIMAL(10,2) NOT NULL,
    reason TEXT,
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Payment Flow

```mermaid
sequenceDiagram
    Frontend->>Payment Service: POST /payments/
    Payment Service->>Database: Create Payment (PENDING)
    Payment Service->>Gateway: Charge card
    Gateway-->>Payment Service: Transaction result
    Payment Service->>Database: Log Transaction
    Payment Service->>Database: Update Payment (COMPLETED)
    Payment Service->>SMTP: Send confirmation email
    Payment Service-->>Frontend: Payment response
```

---

## Payment Statuses

| Status | Description |
|--------|-------------|
| `PENDING` | Payment created, processing |
| `COMPLETED` | Payment successful |
| `FAILED` | Payment declined/error |
| `REFUNDED` | Full refund issued |

---

## Process Payment Request

```json
{
  "order_id": "ORD-1735200000",
  "user_id": "1",
  "email": "customer@example.com",
  "amount": 129.99,
  "currency": "USD",
  "payment_method_id": "pm_card_visa"
}
```

## Payment Response

```json
{
  "id": 43,
  "order_id": "ORD-1735200000",
  "user_id": "1",
  "amount": 129.99,
  "currency": "USD",
  "status": "COMPLETED",
  "created_at": "2025-12-25T23:09:36.145535"
}
```

---

## Email Configuration

The service sends HTML confirmation emails via SMTP:
- **Server**: smtp.gmail.com:587
- **TLS**: Enabled
- **Timeout**: 5 seconds (non-blocking)

> [!NOTE]
> Email sending has a 5-second timeout to prevent blocking payments if SMTP is slow/unavailable.

---

## Kubernetes Deployment

| Resource | Value |
|----------|-------|
| Replicas | 3 |
| Image | `payment-backend:latest` |
| Port | 8000 |
| Database | `payment-db:5432` |

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection
- `MAIL_SERVER`, `MAIL_PORT` - SMTP config
- `MAIL_USERNAME`, `MAIL_PASSWORD` - SMTP credentials

---

## File Structure
```
payment-service-backend/
├── app/
│   ├── main.py           # FastAPI app
│   ├── routers/
│   │   └── payments.py   # Payment endpoints
│   ├── services/
│   │   ├── gateway.py    # Mock payment gateway
│   │   └── email.py      # Email notifications
│   ├── models.py         # SQLAlchemy models
│   ├── schemas.py        # Pydantic schemas
│   ├── database.py       # DB config
│   └── config.py         # Settings
├── Dockerfile
└── requirements.txt
```

---

## Key Features
- ✅ Payment processing with mock gateway
- ✅ Transaction logging
- ✅ HTML email confirmations (5s timeout)
- ✅ Refund handling
- ✅ Payment history per user
- ✅ Multi-currency support

