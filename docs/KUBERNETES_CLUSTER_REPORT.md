# Kubernetes Cluster Architecture Report

## Overview
The e-commerce platform runs on a **Kind (Kubernetes in Docker)** cluster named **"magic-box"** with a multi-node architecture designed for local development and testing.

---

## Cluster Configuration

### Cluster Specification
| Property | Value |
|----------|-------|
| Cluster Name | `magic-box` |
| Kubernetes Version | v1.31.1 |
| Platform | Kind (Kubernetes in Docker) |
| Nodes | 4 (1 control-plane + 3 workers) |

### Node Architecture
```mermaid
graph TD
    subgraph Kind Cluster
        CP[magic-box-control-plane]
        W1[magic-box-worker]
        W2[magic-box-worker2]
        W3[magic-box-worker3]
    end
    
    Internet -->|Port 80/443| CP
    CP --> W1
    CP --> W2
    CP --> W3
```

### Port Mappings
```yaml
# kind-config.yaml
- containerPort: 80
  hostPort: 80
  protocol: TCP
- containerPort: 443
  hostPort: 443
  protocol: TCP
```

---

## Service Topology

```mermaid
graph TB
    subgraph External
        Client[Browser/Client]
    end
    
    subgraph Ingress Layer
        NGINX[NGINX Ingress Controller]
    end
    
    subgraph Backend Services
        AUTH[Auth Service :8000]
        PRODUCT[Product Service :5000]
        ORDER[Order Service :8000]
        PAYMENT[Payment Service :8000]
        RECO[Recommendation Service :8000]
    end
    
    subgraph Databases
        AUTH_DB[(Auth DB)]
        PRODUCT_DB[(Product DB)]
        ORDER_DB[(Order DB)]
        PAYMENT_DB[(Payment DB)]
        RECO_DB[(Recommendation DB)]
    end
    
    subgraph ML Infrastructure
        MILVUS[(Milvus)]
        REDIS[(Redis)]
        ETCD[(Etcd)]
        MINIO[(MinIO)]
    end
    
    subgraph Frontend
        UI[Unified Frontend :80]
    end
    
    Client --> NGINX
    NGINX --> UI
    NGINX --> AUTH
    NGINX --> PRODUCT
    NGINX --> ORDER
    NGINX --> PAYMENT
    NGINX --> RECO
    
    AUTH --> AUTH_DB
    PRODUCT --> PRODUCT_DB
    ORDER --> ORDER_DB
    PAYMENT --> PAYMENT_DB
    RECO --> RECO_DB
    RECO --> MILVUS
    RECO --> REDIS
    MILVUS --> ETCD
    MILVUS --> MINIO
```

---

## Ingress Routing

All external traffic is routed through NGINX Ingress Controller:

| External Path | Internal Service | Rewrite Rule |
|---------------|------------------|--------------|
| `/api/auth/*` | auth-backend:8000 | `/api/v1/*` |
| `/api/orders/*` | order-backend:8000 | `/api/v1/*` |
| `/api/payments/*` | payment-backend:8000 | `/payments/*` |
| `/api/products/*` | product-backend:5000 | `/products/*` |
| `/api/recommendations/user/*` | recommendation-backend:8000 | `/api/v1/recommendations/*` |
| `/api/recommendations/events/*` | recommendation-backend:8000 | `/api/v1/events/*` |
| `/api/recommendations/admin/*` | recommendation-backend:8000 | `/api/v1/admin/*` |
| `/*` | unified-frontend:80 | (no rewrite) |

---

## Service Deployments

### Backend Services

| Service | Replicas | Image | Port |
|---------|----------|-------|------|
| auth-backend | 3 | auth-backend:v3 | 8000 |
| product-backend | 3 | product-backend:latest | 5000 |
| order-backend | 3 | order-backend:latest | 8000 |
| payment-backend | 3 | payment-backend:latest | 8000 |
| recommendation-backend | 3 | recommendation-backend:v19 | 8000 |
| unified-frontend | 2 | unified-frontend:v8 | 80 |

### Database Services

| Service | Image | Port | Storage |
|---------|-------|------|---------|
| auth-db | postgres:15 | 5432 | PVC 1Gi |
| product-db | postgres:15 | 5432 | PVC 1Gi |
| order-db | postgres:15 | 5432 | PVC 1Gi |
| payment-db | postgres:15 | 5432 | PVC 1Gi |
| recommendation-db | postgres:15 | 5432 | PVC 1Gi |

### ML Infrastructure (Recommendation)

| Service | Image | Port | Storage |
|---------|-------|------|---------|
| recommendation-milvus | milvusdb/milvus:v2.3.3 | 19530 | PVC 5Gi |
| recommendation-redis | redis:7-alpine | 6379 | PVC 1Gi |
| recommendation-etcd | quay.io/coreos/etcd:v3.5.5 | 2379 | PVC 1Gi |
| recommendation-minio | minio/minio | 9000 | PVC 5Gi |

---

## Inter-Service Communication

### Service Discovery
All services communicate via **Kubernetes DNS**:
- `<service-name>.<namespace>.svc.cluster.local`
- Default namespace used

### Communication Patterns

| Source | Destination | Protocol | Purpose |
|--------|-------------|----------|---------|
| Frontend | All backends | HTTP/REST | API calls |
| Recommendation | Product Service | HTTP | Product sync |
| Recommendation | Milvus | gRPC | Vector search |
| All backends | Their DB | PostgreSQL | Data storage |
| Payment | SMTP Server | SMTP | Email notifications |

---

## Kubernetes Resources

### ConfigMaps & Secrets

| Name | Type | Contents |
|------|------|----------|
| db-secrets | Secret | Database passwords |
| app-secrets | Secret | JWT key, SMTP credentials |
| recommendation-secrets | Secret | API keys, model config |

### Persistent Volumes

Total PV Claims: 12
- 5× Database PVCs (5Gi each)
- 4× ML Infrastructure PVCs
- Frontend cache PVC

---

## Deployment Commands

### Create Cluster
```bash
kind create cluster --name magic-box --config kind-config.yaml
```

### Load Images to Kind
```bash
kind load docker-image <image>:<tag> --name magic-box
```

### Deploy Services
```bash
kubectl apply -f kubernetes/secrets.yaml
kubectl apply -f kubernetes/auth.yaml
kubectl apply -f kubernetes/product.yaml
kubectl apply -f kubernetes/order.yaml
kubectl apply -f kubernetes/payment.yaml
kubectl apply -f kubernetes/recommendation.yaml
kubectl apply -f kubernetes/frontend.yaml
kubectl apply -f kubernetes/ingress.yaml
```

### Install Ingress Controller
```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml
```

---

## Health Monitoring

### Check All Pods
```bash
kubectl get pods
```

### Check Service Endpoints
```bash
kubectl get endpoints
```

### View Logs
```bash
kubectl logs -l app=<service-name> --tail=50
```

---

## Key Architecture Decisions

1. **Multi-replica deployments** (3 replicas each) for high availability
2. **Separate databases** per microservice for data isolation
3. **NGINX Ingress** for unified entry point and path-based routing
4. **Kind cluster** for portable local development
5. **Vector database (Milvus)** for ML-powered recommendations
6. **Redis caching** for recommendation response caching

