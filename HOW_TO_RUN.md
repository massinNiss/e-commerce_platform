# Complete Guide: Running the E-Commerce Microservices App

## Quick Start (Docker Compose)

### Prerequisites
- Docker Desktop installed and running
- Git installed
- At least 8GB RAM available

### Step 1: Navigate to Project
```powershell
cd c:\Users\issam\Downloads\e-commerce-app-wsr\ecommerce-platform
```

### Step 2: Run All Services
```powershell
docker-compose up --build
```

### Step 3: Access the Application
| Service | URL |
|---------|-----|
| **Main App** | http://localhost |
| Auth API | http://localhost/api/auth/ |
| Orders API | http://localhost/api/orders/ |
| Payments API | http://localhost/api/payments/ |
| Products API | http://localhost/api/products/ |

---

## If You Get Build Errors

### Error: "path not found"
The docker-compose.yml expects these paths:

| Service | Expected Path |
|---------|---------------|
| Auth Backend | `./ecommerce-platform-feature-auth-service/auth-service/backend` |
| Auth Frontend | `./ecommerce-platform-feature-auth-service/auth-service/frontend` |
| Order Backend | `./ecommerce-platform-feature-order-service/order-service/backend` |
| Order Frontend | `./ecommerce-platform-feature-order-service/order-service/frontend` |
| Payment Backend | `./ecommerce-platform-feature-payment-service/payment-service-backend` |
| Payment Frontend | `./ecommerce-platform-feature-payment-service/payment-service-frontend` |
| Product Backend | `./ecommerce-platform-feature-product-service/backend` |
| Product Frontend | `./ecommerce-platform-feature-product-service` |

**Verify these folders exist before running docker-compose.**

---

## Service Dependencies

```
┌─────────────────────────────────────────────────────────┐
│                    NGINX (Port 80)                       │
│              Routes all traffic to services              │
└─────────────────────────────────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
   ┌───────────┐    ┌───────────┐    ┌───────────┐
   │  unified  │    │   auth    │    │  product  │
   │ frontend  │    │  service  │    │  service  │
   └───────────┘    └─────┬─────┘    └─────┬─────┘
                          │                │
                    ┌─────┴─────┐    ┌─────┴─────┐
                    │ auth-db   │    │product-db │
                    │ Postgres  │    │   MySQL   │
                    └───────────┘    └───────────┘
                          ▲
         ┌────────────────┼────────────────┐
         │                │                │
   ┌─────┴─────┐    ┌─────┴─────┐    ┌─────┴─────┐
   │  order    │───▶│  payment  │    │  order-db │
   │  service  │    │  service  │    │ Postgres  │
   └───────────┘    └───────────┘    └───────────┘
```

---

## Startup Order (Automatic via depends_on)

1. **Databases start first** (auth-db, order-db, product-db)
2. **Backends start after DBs are healthy**
3. **Frontends start after backends**
4. **NGINX starts last** (needs all services)

---

## Common Commands

```powershell
# Start all services
docker-compose up --build

# Start in background
docker-compose up -d --build

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f auth-backend

# Stop all services
docker-compose down

# Stop and remove volumes (reset databases)
docker-compose down -v

# Rebuild single service
docker-compose up --build auth-backend

# Check service status
docker-compose ps
```

---

## Troubleshooting

### Database Connection Errors
```powershell
# Wait for databases to be healthy
docker-compose logs auth-db
# Look for: "database system is ready to accept connections"
```

### Port Already in Use
```powershell
# Check what's using port 80
netstat -ano | findstr :80

# Stop conflicting service or change port in docker-compose.yml
```

### Service Won't Start
```powershell
# Check specific service logs
docker-compose logs payment-backend

# Rebuild from scratch
docker-compose down -v
docker-compose build --no-cache
docker-compose up
```

---

## Verify Services Are Connected

### Test 1: Health Checks
```powershell
# Auth service
curl http://localhost/api/auth/utils/health-check/

# Orders service
curl http://localhost/api/orders/utils/health-check/
```

### Test 2: Check Docker Network
```powershell
docker network inspect ecommerce-platform_ecommerce-network
```

### Test 3: Inter-service Communication
```powershell
# From inside order-backend, call auth-backend
docker exec order-backend curl http://auth-backend:8000/api/v1/utils/health-check/
```

---

## Environment Variables Reference

| Variable | Service | Description |
|----------|---------|-------------|
| `DATABASE_URL` | All backends | Database connection string |
| `SECRET_KEY` | All backends | JWT signing key |
| `AUTH_SERVICE_URL` | Order | Auth service endpoint |
| `PRODUCT_SERVICE_URL` | Order | Product service endpoint |
| `PAYMENT_SERVICE_URL` | Order | Payment service endpoint |

---

## Next Steps After Running

1. Access http://localhost
2. Register a new user via Auth service
3. Browse products
4. Create an order
5. Process payment
