# Order Service README

## Order Service Microservice

Order management microservice for the e-commerce platform.

### Features
- Order creation and management
- Order item tracking
- Shipment management
- Integration with Auth Service
- Integration with Product Service
- Integration with Payment Service

### Database Schema

The service manages three main tables:

#### order
- id (UUID, PK)
- user_id (UUID, FK)
- status (pending, processing, shipped, delivered, cancelled, returned)
- payment_status (pending, completed, failed, refunded)
- total_amount, tax_amount, shipping_amount, discount_amount
- created_at, updated_at

#### order_item
- id (UUID, PK)
- order_id (UUID, FK)
- product_id (UUID)
- product_name
- quantity
- unit_price
- subtotal
- product_metadata (JSON)

#### shipping_address
- id (UUID, PK)
- order_id (UUID, FK)
- recipient_name, phone_number
- street_address, city, state, postal_code, country

#### shipment
- id (UUID, PK)
- order_id (UUID, FK)
- tracking_number
- carrier
- status (pending, in_transit, delivered, failed)
- estimated_delivery
- shipped_at, delivered_at

### API Endpoints

#### Orders
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders` - List user's orders
- `GET /api/v1/orders/{order_id}` - Get order details
- `PUT /api/v1/orders/{order_id}` - Update order
- `DELETE /api/v1/orders/{order_id}` - Delete order

#### Order Items
- `POST /api/v1/orders/{order_id}/items` - Add item to order
- `GET /api/v1/orders/{order_id}/items` - Get order items

#### Shipments
- `POST /api/v1/orders/{order_id}/shipment` - Create shipment

#### Utils
- `GET /api/v1/utils/health-check/` - Health check

### Service Integration

**Auth Service**
- Verify JWT tokens
- Get current user information

**Product Service**
- Fetch product details
- Check product availability

**Payment Service**
- Process payments
- Handle refunds

### Setup

```bash
# Install dependencies
pip install -e .

# Run migrations
alembic upgrade head

# Start service
python run.py
```

### Environment Variables

```
POSTGRES_SERVER=db
POSTGRES_PORT=5432
POSTGRES_DB=orderdb
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

AUTH_SERVICE_URL=http://localhost:8000
PRODUCT_SERVICE_URL=http://localhost:8001
PAYMENT_SERVICE_URL=http://localhost:8003

BACKEND_CORS_ORIGINS=http://localhost:3000
```
