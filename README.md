# 🛒 ShopElite - E-Commerce Microservices Platform

A modern, scalable e-commerce platform built with microservices architecture, featuring **ML-powered recommendations**, containerized with Docker and orchestrated with Kubernetes on the **Magic-Box** multi-node cluster.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Docker](https://img.shields.io/badge/docker-ready-blue.svg)
![Kubernetes](https://img.shields.io/badge/kubernetes-ready-326CE5.svg)
![Kind](https://img.shields.io/badge/Kind-Magic--Box-purple.svg)

---

## 📑 Table of Contents

1. [Overview](#-overview)
2. [Prerequisites](#-prerequisites)
3. [Architecture](#️-architecture)
4. [Technology Stack](#-technology-stack)
5. [Quick Start Guide](#-quick-start-guide)
   - [Step 1: Clone the Repository](#step-1-clone-the-repository)
   - [Step 2: Create the Magic-Box Cluster](#step-2-create-the-magic-box-cluster)
   - [Step 3: Build Docker Images](#step-3-build-all-docker-images)
   - [Step 4: Load Images into Kind](#step-4-load-images-into-kind-cluster)
   - [Step 5: Install NGINX Ingress Controller](#step-5-install-nginx-ingress-controller)
   - [Step 6: Deploy Kubernetes Manifests](#step-6-deploy-all-kubernetes-manifests)
   - [Step 7: Verify Deployments](#step-7-verify-all-deployments)
   - [Step 8: Seed Database](#step-8-seed-database-with-products--users)
   - [Step 9: Initialize ML Pipeline](#step-9-initialize-ml-recommendation-pipeline)
6. [Alternative: Docker Compose Setup](#-alternative-docker-compose-quick-start)
7. [Microservices Details](#-microservices-details)
8. [ML Recommendation System](#-ml-recommendation-system)
9. [API Reference](#-api-reference)
10. [Access the Application](#-access-the-application)
11. [Testing the Application](#-testing-application-functionalities)
12. [Monitoring with Prometheus & Grafana](#-monitoring-with-prometheus--grafana)
    - [Deploy Monitoring Stack](#part-1-deploy-monitoring-stack)
    - [Access Grafana Dashboard](#part-2-access-grafana-dashboard)
    - [Configure Service Monitoring](#part-3-configure-service-monitoring)
    - [Pre-built Dashboards](#pre-built-dashboards)
    - [Creating Custom Dashboards](#creating-custom-dashboards)
    - [PromQL Queries Reference](#promql-queries-reference)
    - [Alerting Configuration](#alerting-configuration)
13. [DevOps: Jenkins & Terraform](#-devops-jenkins--terraform-integration)
    - [Terraform Setup](#terraform-infrastructure-as-code)
    - [Jenkins CI/CD Pipeline](#jenkins-cicd-pipeline)
14. [Project Structure](#-project-structure)
15. [Default Credentials](#-default-credentials)
16. [Troubleshooting](#-troubleshooting)
17. [Code Update Workflow](#-code-update-workflow)
18. [Cleanup](#-cleanup)
19. [Quick Reference Commands](#-quick-reference-commands)
20. [Additional Documentation](#-additional-documentation)
21. [Changelog](#-changelog)
22. [License](#-license)

---

## 📖 Overview

**ShopElite** is a comprehensive e-commerce platform demonstrating modern microservices architecture with:

- **5 Independent Backend Services** - Auth, Product, Order, Payment, Recommendation
- **AI-Powered Recommendations** - Hybrid ML using SBERT embeddings + Neural Collaborative Filtering
- **Kubernetes Orchestration** - Production-ready deployment on Kind cluster
- **Real-time Personalization** - User interaction tracking and dynamic recommendations
- **Full Monitoring Stack** - Prometheus & Grafana for metrics and dashboards
- **CI/CD Pipeline** - Jenkins integration with Terraform IaC

### Key Statistics

| Metric | Value |
|--------|-------|
| **Total Products** | 430 |
| **Product Embeddings** | 860 in Milvus |
| **User Interactions** | 239+ tracked |
| **Backend Replicas** | 3 per service |
| **Total Pods** | ~25 running |
| **Kubernetes Nodes** | 4 (1 control-plane + 3 workers) |

---

## 📋 Prerequisites

| Tool | Version | Installation |
|------|---------|--------------|
| **Docker Desktop** | Latest | [docker.com](https://docker.com) |
| **Kind** | v0.20+ | `choco install kind` or [kind.sigs.k8s.io](https://kind.sigs.k8s.io) |
| **kubectl** | v1.28+ | `choco install kubernetes-cli` |
| **Helm** | v3.0+ | `choco install kubernetes-helm` (for monitoring) |
| **Python** | 3.10+ | [python.org](https://python.org) |
| **Git** | Any | [git-scm.com](https://git-scm.com) |
| **Terraform** | v1.0+ | `choco install terraform` (optional, for IaC) |

### Verify Prerequisites

```powershell
docker --version
kind --version
kubectl version --client
helm version
python --version
git --version
terraform --version  # optional
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        Magic-Box Kind Cluster                               │
│                    (1 Control Plane + 3 Worker Nodes)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     NGINX Ingress Controller                         │   │
│  │                   (Runs on Control Plane Node)                       │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│    ┌──────────────────────────────────────────────────────────────────┐    │
│    │                     Microservices Layer                          │    │
│    │  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐          │    │
│    │  │   Frontend    │ │     Auth      │ │    Product    │          │    │
│    │  │    (React)    │ │   (FastAPI)   │ │   (Node.js)   │          │    │
│    │  │   3 replicas  │ │   3 replicas  │ │   3 replicas  │          │    │
│    │  └───────────────┘ └───────────────┘ └───────────────┘          │    │
│    │  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐          │    │
│    │  │    Order      │ │   Payment     │ │Recommendation │          │    │
│    │  │   (FastAPI)   │ │   (FastAPI)   │ │(FastAPI + ML) │          │    │
│    │  │   3 replicas  │ │   3 replicas  │ │   3 replicas  │          │    │
│    │  └───────────────┘ └───────────────┘ └───────────────┘          │    │
│    └──────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│    ┌──────────────────────────────────────────────────────────────────┐    │
│    │                      Data Layer                                  │    │
│    │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │    │
│    │  │Auth DB  │ │Order DB │ │Payment  │ │Product  │ │Rec DB   │   │    │
│    │  │Postgres │ │Postgres │ │Postgres │ │ MySQL   │ │Postgres │   │    │
│    │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘   │    │
│    │  ┌─────────┐ ┌─────────┐ ┌─────────┐                           │    │
│    │  │ Milvus  │ │  Redis  │ │  MinIO  │  (ML Infrastructure)      │    │
│    │  │(Vectors)│ │ (Cache) │ │(Storage)│                           │    │
│    │  └─────────┘ └─────────┘ └─────────┘                           │    │
│    └──────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│    ┌──────────────────────────────────────────────────────────────────┐    │
│    │                   Monitoring Layer (Optional)                     │    │
│    │  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────┐   │    │
│    │  │  Prometheus │───▶│   Grafana   │    │   AlertManager      │   │    │
│    │  │    :9090    │    │    :3000    │    │      :9093          │   │    │
│    │  └─────────────┘    └─────────────┘    └─────────────────────┘   │    │
│    └──────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Service Communication Flow

```
User Browser (http://localhost)
        │
        ▼
┌─────────────────────────────┐
│  NGINX Ingress Controller   │  ← Port-forward: 80:80
│  (ingress-nginx namespace)  │
└─────────────────────────────┘
        │
        ├─── / ──────────────────────► unified-frontend:80
        │
        ├─── /api/products/* ────────► product-backend:5000 ──► product-db:3306
        │
        ├─── /api/auth/* ────────────► auth-backend:8000 ──────► auth-db:5432
        │
        ├─── /api/orders/* ──────────► order-backend:8000 ─────► order-db:5432
        │
        ├─── /api/payments/* ────────► payment-backend:8000 ───► payment-db:5432
        │
        └─── /api/recommendations/* ─► recommendation-backend:8000
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    ▼                         ▼                         ▼
            recommendation-db:5432    recommendation-milvus:19530  recommendation-redis:6379
```

---

## 🔧 Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, Vite, CSS Variables, Lucide Icons |
| **Backend (Product)** | Node.js, Express, Sequelize |
| **Backend (Auth/Order/Payment)** | Python 3.11, FastAPI, SQLAlchemy |
| **Backend (ML)** | Python 3.11, FastAPI, PyTorch |
| **ML Models** | SBERT (all-MiniLM-L6-v2), NCF (Neural Collaborative Filtering) |
| **Databases** | MySQL 8.0, PostgreSQL 15/16 |
| **Vector DB** | Milvus 2.x |
| **Cache** | Redis |
| **Object Storage** | MinIO |
| **Container Runtime** | Docker, containerd |
| **Orchestration** | Kubernetes 1.31.1 |
| **Ingress** | NGINX Ingress Controller |
| **Monitoring** | Prometheus, Grafana |
| **CI/CD** | Jenkins |
| **IaC** | Terraform |

---

## 🚀 Quick Start Guide

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd ecommerce-platform
```

---

### Step 2: Create the Magic-Box Cluster

> ⏱️ **Time: ~2 minutes**

```powershell
# Create the 4-node Kind cluster
kind create cluster --config kind-config.yaml

# Verify cluster creation
kubectl get nodes
```

**Expected output:**
```
NAME                      STATUS   ROLES           AGE   VERSION
magic-box-control-plane   Ready    control-plane   1m    v1.34.0
magic-box-worker          Ready    <none>          1m    v1.34.0
magic-box-worker2         Ready    <none>          1m    v1.34.0
magic-box-worker3         Ready    <none>          1m    v1.34.0
```

---

### Step 3: Build All Docker Images

> ⏱️ **Time: ~10-15 minutes** (recommendation-backend takes longest due to PyTorch)

```powershell
# 1. Auth Backend (FastAPI + Python)
docker build -t auth-backend:v3 ecommerce-platform-feature-auth-service/auth-service/backend/

# 2. Order Backend (FastAPI + Python)
docker build -t order-backend:latest ecommerce-platform-feature-order-service/order-service/backend/

# 3. Payment Backend (FastAPI + Python)
docker build -t payment-backend:latest ecommerce-platform-feature-payment-service/payment-service-backend/

# 4. Product Backend (Node.js + Express)
docker build -t product-backend:latest ecommerce-platform-feature-product-service/backend/

# 5. Recommendation Backend (FastAPI + PyTorch + ML) - Takes ~5 mins
docker build --target production -t recommendation-backend:v19 ecommerce-platform-recommandation-system/

# 6. Unified Frontend (React + Vite)
docker build -t unified-frontend:v8 unified-frontend/
```

---

### Step 4: Load Images into Kind Cluster

> ⚠️ **IMPORTANT:** Kind runs in isolated Docker containers. You must load images into the cluster.

```powershell
kind load docker-image auth-backend:v3 --name magic-box
kind load docker-image order-backend:latest --name magic-box
kind load docker-image payment-backend:latest --name magic-box
kind load docker-image product-backend:latest --name magic-box
kind load docker-image recommendation-backend:v19 --name magic-box
kind load docker-image unified-frontend:v8 --name magic-box
```

> 💡 Each image load takes 10-60 seconds depending on size.

---

### Step 5: Install NGINX Ingress Controller

```powershell
# Install ingress-nginx for Kind
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml

# Wait for ingress controller to be ready
kubectl wait --namespace ingress-nginx --for=condition=ready pod --selector=app.kubernetes.io/component=controller --timeout=120s

# Apply patch to run on control-plane node
kubectl patch deployment ingress-nginx-controller -n ingress-nginx --patch-file ingress-patch.yaml
```

---

### Step 6: Deploy All Kubernetes Manifests

```powershell
# 1. Core Configuration
kubectl apply -f kubernetes/secrets.yaml
kubectl apply -f kubernetes/storage.yaml

# 2. Databases (wait for them to be ready)
kubectl apply -f kubernetes/databases.yaml
kubectl wait --for=condition=available deployment/auth-db --timeout=120s
kubectl wait --for=condition=available deployment/order-db --timeout=120s
kubectl wait --for=condition=available deployment/product-db --timeout=120s
kubectl wait --for=condition=available deployment/payment-db --timeout=120s

# 3. Backend Services
kubectl apply -f kubernetes/auth.yaml
kubectl apply -f kubernetes/product.yaml
kubectl apply -f kubernetes/order.yaml
kubectl apply -f kubernetes/payment.yaml
kubectl apply -f kubernetes/recommendation.yaml

# 4. Frontend & Ingress
kubectl apply -f kubernetes/frontend.yaml
kubectl apply -f kubernetes/ingress.yaml
```

---

### Step 7: Verify All Deployments

```powershell
kubectl get deployments
```

**Expected: All 15 deployments should show READY**

```
NAME                     READY   UP-TO-DATE   AVAILABLE
auth-backend             3/3     3            3
auth-db                  1/1     1            1
order-backend            3/3     3            3
order-db                 1/1     1            1
payment-backend          3/3     3            3
payment-db               1/1     1            1
product-backend          3/3     3            3
product-db               1/1     1            1
recommendation-backend   3/3     3            3
recommendation-db        1/1     1            1
recommendation-etcd      1/1     1            1
recommendation-milvus    1/1     1            1
recommendation-minio     1/1     1            1
recommendation-redis     1/1     1            1
unified-frontend         3/3     3            3
```

---

### Step 8: Seed Database with Products & Users

> ⏱️ **Time: ~5-10 minutes**

```powershell
# Install Python dependencies
pip install requests

# Run the seeding script
python scripts/seed_data.py
```

**This creates:**
- ✅ 10 Users (user1@example.com to user10@example.com)
- ✅ 430 Products across categories (Electronics, Clothing, Sports, Food, Home)

---

### Step 9: Initialize ML Recommendation Pipeline

> ⏱️ **Time: ~2-3 minutes**

After seeding products, you must sync them to the recommendation service and generate embeddings:

```powershell
# 1. Sync products from Product Service to Recommendation Service
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/sync-products" -Method Post

# Expected: {"status": "success", "message": "Synced X new products, updated Y"}
```

```powershell
# 2. Generate SBERT embeddings for all products (stored in Milvus)
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/generate-embeddings" -Method Post

# Expected: {"status": "success", "processed": 430, "message": "Generated embeddings for 430 products"}
```

```powershell
# 3. Verify ML pipeline status
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/ml-status" -Method Get

# Expected:
# milvus_connected   : True
# product_embeddings : 860 (or similar count)
# ncf_trained        : False (trains automatically with 50+ user interactions)
```

> 💡 **Note:** The NCF (Neural Collaborative Filtering) model trains automatically when user interactions reach 50+. You can also trigger it manually:

```powershell
# Manual NCF training (optional - auto-trains with user activity)
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/train-ncf-model" -Method Post
```

---

## 🐳 Alternative: Docker Compose Quick Start

For a simpler local setup without Kubernetes:

### Step 1: Navigate to Project

```powershell
cd ecommerce-platform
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

### Common Docker Compose Commands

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

# Check service status
docker-compose ps
```

---

## 🔌 Microservices Details

### 1. Auth Service (FastAPI)

| Property | Value |
|----------|-------|
| **Port** | 8000 |
| **Database** | PostgreSQL (auth-db) |
| **Replicas** | 3 |

**Key Features:**
- User registration and login
- JWT token generation and validation
- Password hashing (bcrypt)
- User profile management
- Admin user management
- Message/inbox system

### 2. Product Service (Node.js)

| Property | Value |
|----------|-------|
| **Port** | 5000 |
| **Database** | MySQL (product-db) |
| **Replicas** | 3 |

**Key Features:**
- CRUD operations for products
- Product search and filtering
- Category management
- Pagination support
- Swagger API documentation

### 3. Order Service (FastAPI)

| Property | Value |
|----------|-------|
| **Port** | 8000 |
| **Database** | PostgreSQL (order-db) |
| **Replicas** | 3 |

**Key Features:**
- Order creation and management
- Order history tracking
- Order status updates
- Multi-item orders support

### 4. Payment Service (FastAPI)

| Property | Value |
|----------|-------|
| **Port** | 8000 |
| **Database** | PostgreSQL (payment-db) |
| **Replicas** | 3 |

**Key Features:**
- Payment processing
- Payment method management
- Transaction history
- Email notifications (with timeout)

### 5. Recommendation Service (FastAPI + ML)

| Property | Value |
|----------|-------|
| **Port** | 8000 |
| **Database** | PostgreSQL (recommendation-db) |
| **Vector DB** | Milvus |
| **Cache** | Redis |
| **Object Storage** | MinIO |
| **Replicas** | 3 |

**Key Features:**
- Content-Based Filtering (SBERT embeddings)
- Collaborative Filtering (NCF deep learning)
- Hybrid recommendations
- User interaction tracking
- Trending product detection

---

## 🤖 ML Recommendation System

### Model Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     HYBRID RECOMMENDATION ENGINE                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │  Content-Based  │  │ Collaborative   │  │   Popularity    │  │
│  │     (SBERT)     │  │    (NCF)        │  │   (Trending)    │  │
│  │                 │  │                 │  │                 │  │
│  │ Product Text →  │  │ User History → │  │ View/Purchase → │  │
│  │ 384-dim vectors │  │ Neural Network  │  │ Trending Score  │  │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘  │
│           │                    │                    │           │
│           └────────────────────┼────────────────────┘           │
│                                ▼                                 │
│                    ┌─────────────────────┐                      │
│                    │   Hybrid Scorer     │                      │
│                    │ (Weighted Fusion)   │                      │
│                    └──────────┬──────────┘                      │
│                               │                                  │
│                               ▼                                  │
│                    ┌─────────────────────┐                      │
│                    │  Personalized       │                      │
│                    │  Recommendations    │                      │
│                    └─────────────────────┘                      │
└─────────────────────────────────────────────────────────────────┘
```

### Recommendation Badges

| Badge | Trigger |
|-------|---------|
| Based on your interest in X | Category affinity detected |
| Similar to viewed items | Content similarity match |
| Popular with similar shoppers | Collaborative filtering signal |
| Trending now | High popularity score |
| New arrival | Product < 7 days old |

### ML Pipeline Status Check

```powershell
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/ml-status" -Method Get
```

| Component | Expected Status |
|-----------|-----------------|
| `milvus_connected` | True |
| `product_embeddings` | 860 |
| `ncf_trained` | True (after 50+ interactions) |

---

## 📡 API Reference

### Auth Service (`/api/auth/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login` | User login |
| POST | `/register` | User registration |
| GET | `/users/me` | Get current user profile |
| POST | `/login/access-token` | Get access token (OAuth2) |

### Product Service (`/api/products/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List all products |
| GET | `/:id` | Get single product |
| POST | `/` | Create product |
| PUT | `/:id` | Update product |
| DELETE | `/:id` | Delete product |

### Order Service (`/api/orders/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List user orders |
| POST | `/` | Create new order |
| GET | `/:id` | Get order details |
| DELETE | `/:id` | Cancel order |

### Payment Service (`/api/payments/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/process` | Process payment |
| GET | `/history` | Get payment history |
| POST | `/refund` | Request refund |

### Recommendation Service (`/api/recommendations/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/user/:id` | Get user recommendations |
| GET | `/product/:id` | Get similar products |
| GET | `/trending` | Get trending products |
| POST | `/events` | Track user events |
| POST | `/admin/sync-products` | Sync products |
| POST | `/admin/generate-embeddings` | Generate SBERT embeddings |
| POST | `/admin/train-ncf-model` | Train NCF model |
| GET | `/admin/ml-status` | Check ML pipeline status |

---

## 🌐 Access the Application

| URL | Description |
|-----|-------------|
| **http://localhost** | 🏠 Main Frontend (React) |
| http://localhost/api/products | 📦 Products API |
| http://localhost/api/auth | 🔐 Auth API |
| http://localhost/api/orders | 📋 Orders API |
| http://localhost/api/payments | 💳 Payments API |
| http://localhost/api/recommendations | 🤖 ML Recommendations API |

### Browser Testing

1. **Homepage**: http://localhost
2. **Products Page**: http://localhost/products
3. **Product Detail**: http://localhost/products/1
4. **Login Page**: http://localhost/login
5. **Admin Login**: http://localhost/admin/login

---

## ✅ Testing Application Functionalities

### 1. Test Products API

```powershell
# Get list of products
Invoke-RestMethod -Uri "http://localhost/api/products?limit=3" -Method Get

# Get products by category
Invoke-RestMethod -Uri "http://localhost/api/products?category=Electronics" -Method Get

# Get single product
Invoke-RestMethod -Uri "http://localhost/api/products/1" -Method Get
```

### 2. Test User Authentication

```powershell
# Register a new user
$body = @{
    email = "test@example.com"
    password = "TestPassword123!"
    name = "Test User"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost/api/auth/register" -Method Post -Body $body -ContentType "application/json"

# Login
$loginBody = @{
    email = "test@example.com"
    password = "TestPassword123!"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$token = $response.access_token
echo "Token: $token"
```

### 3. Test Admin Login

```powershell
$adminBody = @{
    email = "admin@localhost.com"
    password = "AdminPassword123!"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost/api/auth/login" -Method Post -Body $adminBody -ContentType "application/json"
```

### 4. Test ML Recommendation System

```powershell
# Check ML pipeline status
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/ml-status" -Method Get

# Get similar products (content-based)
Invoke-RestMethod -Uri "http://localhost/api/recommendations/product/1" -Method Get

# Generate embeddings (admin operation)
Invoke-RestMethod -Uri "http://localhost/api/recommendations/admin/generate-embeddings" -Method Post
```

### 5. Test Order Creation (with Auth Token)

```powershell
# First login to get token
$loginBody = @{ email = "user1@example.com"; password = "Password123!" } | ConvertTo-Json
$auth = Invoke-RestMethod -Uri "http://localhost/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"

# Create order
$headers = @{ Authorization = "Bearer $($auth.access_token)" }
$orderBody = @{
    items = @(
        @{ product_id = 1; quantity = 2 }
    )
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost/api/orders" -Method Post -Body $orderBody -ContentType "application/json" -Headers $headers
```

---

## 📊 Monitoring with Prometheus & Grafana

This section covers deploying and using **Prometheus** and **Grafana** for monitoring your e-commerce platform.

### Prerequisites for Monitoring

Ensure Helm is installed:
```powershell
choco install kubernetes-helm
helm version
```

### Part 1: Deploy Monitoring Stack

#### Step 1: Add Helm Repository

```powershell
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
```

#### Step 2: Create Monitoring Namespace

```powershell
kubectl create namespace monitoring
```

#### Step 3: Install kube-prometheus-stack

```powershell
helm install prometheus prometheus-community/kube-prometheus-stack `
  --namespace monitoring `
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false `
  --set prometheus.prometheusSpec.podMonitorSelectorNilUsesHelmValues=false
```

> **Note**: The `serviceMonitorSelectorNilUsesHelmValues=false` flag allows Prometheus to scrape **all** ServiceMonitors in the cluster.

#### Step 4: Verify Deployment

```powershell
kubectl --namespace monitoring get pods
```

**Expected output (all pods Running):**
```
NAME                                                     READY   STATUS    RESTARTS   AGE
alertmanager-prometheus-kube-prometheus-alertmanager-0   2/2     Running   0          5m
prometheus-grafana-75dc985848-xxxxx                      3/3     Running   0          5m
prometheus-kube-prometheus-operator-xxxx                 1/1     Running   0          5m
prometheus-kube-state-metrics-xxxx                       1/1     Running   0          5m
prometheus-prometheus-kube-prometheus-prometheus-0       2/2     Running   0          5m
prometheus-prometheus-node-exporter-xxxx                 1/1     Running   0          5m
```

---

### Part 2: Access Grafana Dashboard

#### Step 1: Port Forward Grafana

```powershell
kubectl port-forward -n monitoring svc/prometheus-grafana 3000:80
```

#### Step 2: Open Dashboard

Open browser to: **http://localhost:3000**

#### Step 3: Login Credentials

| Username | Password |
|----------|----------|
| `admin` | `prom-operator` OR `ydb3y0sF3ILb9ZfmQVintdMx9KOVOe1aaDxnHYN5` |

---

### Pre-built Dashboards

Navigate to: **Dashboards** → **Browse**

Pre-installed dashboards include:
- **Kubernetes / Compute Resources / Cluster** - Overall cluster resource usage
- **Kubernetes / Compute Resources / Namespace (Pods)** - Per-namespace metrics
- **Kubernetes / Compute Resources / Workloads** - Deployment/StatefulSet metrics
- **Node Exporter / Nodes** - Node-level CPU, memory, disk, network
- **Prometheus / Overview** - Prometheus internal metrics
- **Alertmanager / Overview** - Alert status and history

---

### Part 3: Configure Service Monitoring

#### Apply ServiceMonitor for Recommendation Backend

The project includes a ServiceMonitor for the recommendation-backend:

```powershell
kubectl apply -f kubernetes/monitoring-servicemonitor.yaml
```

#### Verify ServiceMonitor is Registered

```powershell
kubectl get servicemonitor -n monitoring
```

#### Check Prometheus Targets

```powershell
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-prometheus 9090:9090
```

Open **http://localhost:9090/targets** to verify your service is being scraped.

---

### Creating Custom Dashboards

#### Step-by-Step Guide

1. Go to **Dashboards** → **New Dashboard**
2. Click **Add visualization**
3. Select **Prometheus** data source
4. Enter your PromQL query
5. Configure visualization options:
   - Choose visualization type (Graph, Gauge, Stat, Table, etc.)
   - Set thresholds and colors
   - Configure legend and axes
6. Click **Apply** to add to dashboard
7. Click **Save dashboard** and give it a name

#### Example: Create a Request Rate Panel

1. Create new visualization
2. Enter query: `sum(rate(http_requests_total[5m]))`
3. Set title: "Request Rate (req/s)"
4. Choose "Time series" visualization
5. Apply and save

#### Example: Create a Service Health Dashboard

Create panels for:

| Panel Title | PromQL Query |
|-------------|--------------|
| Service Up | `up{job="recommendation-backend"}` |
| Request Rate | `sum(rate(http_requests_total[5m]))` |
| Error Rate | `sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) * 100` |
| P95 Latency | `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))` |

---

### PromQL Queries Reference

| Metric | Query | Description |
|--------|-------|-------------|
| Request Rate | `sum(rate(http_requests_total[5m]))` | Requests/second |
| Error Rate | `sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) * 100` | Error percentage |
| P95 Latency | `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))` | 95th percentile response time |
| P99 Latency | `histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))` | 99th percentile response time |
| Service Up | `up{job="recommendation-backend"}` | 1=up, 0=down |
| Memory Usage | `container_memory_usage_bytes{namespace="default"}` | Container memory |
| CPU Usage | `sum(rate(container_cpu_usage_seconds_total{namespace="default"}[5m])) by (pod)` | CPU per pod |
| Pod Restarts | `rate(kube_pod_container_status_restarts_total[1h])` | Restart rate |

---

### Alerting Configuration

#### Pre-configured Alerts

kube-prometheus-stack includes pre-configured alerts for:
- Node down
- Pod crash looping
- High CPU/Memory usage
- Disk space low
- Container OOM killed

View alerts in Grafana: **Alerting** → **Alert rules**

#### Adding Custom Alerts

Create a PrometheusRule:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: recommendation-alerts
  namespace: monitoring
  labels:
    release: prometheus
spec:
  groups:
  - name: recommendation.rules
    rules:
    - alert: HighErrorRate
      expr: |
        sum(rate(http_requests_total{job="recommendation-backend",status=~"5.."}[5m]))
        / sum(rate(http_requests_total{job="recommendation-backend"}[5m])) > 0.05
      for: 5m
      labels:
        severity: critical
      annotations:
        summary: "High error rate on recommendation-backend"
        description: "Error rate is above 5% for more than 5 minutes"
    - alert: ServiceDown
      expr: up{job="recommendation-backend"} == 0
      for: 1m
      labels:
        severity: critical
      annotations:
        summary: "Recommendation service is down"
```

Apply the rule:
```powershell
kubectl apply -f prometheus-rules.yaml
```

---

### Monitoring Quick Reference

```powershell
# Check monitoring pods
kubectl get pods -n monitoring

# Access Grafana (credentials: admin / prom-operator)
kubectl port-forward -n monitoring svc/prometheus-grafana 3000:80

# Access Prometheus
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-prometheus 9090:9090

# Access AlertManager
kubectl port-forward -n monitoring svc/prometheus-kube-prometheus-alertmanager 9093:9093

# List ServiceMonitors
kubectl get servicemonitor -n monitoring

# Apply ServiceMonitor
kubectl apply -f kubernetes/monitoring-servicemonitor.yaml

# Upgrade monitoring stack
helm upgrade prometheus prometheus-community/kube-prometheus-stack -n monitoring

# Uninstall monitoring stack
helm uninstall prometheus -n monitoring
kubectl delete namespace monitoring
```

### Monitoring URLs (with port-forward)

| Service | URL | Credentials |
|---------|-----|-------------|
| **Grafana** | http://localhost:3000 | admin / prom-operator |
| **Prometheus** | http://localhost:9090 | - |
| **AlertManager** | http://localhost:9093 | - |

---

## 🛠️ DevOps: Jenkins & Terraform Integration

### Terraform (Infrastructure as Code)

Terraform manages the lifecycle of the Kind Kubernetes cluster.

#### Terraform Directory Structure

```
terraform/
├── main.tf        # Kind cluster resource definition
├── variables.tf   # Configurable variables
└── outputs.tf     # Cluster information outputs
```

#### Terraform Commands

```powershell
cd terraform

# Initialize - downloads providers
terraform init

# Preview changes (dry run)
terraform plan

# Create the cluster
terraform apply -auto-approve

# View outputs
terraform output

# Delete the cluster
terraform destroy -auto-approve
```

#### Terraform Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `cluster_name` | magic-box | Kind cluster name |
| `kubernetes_version` | v1.31.1 | K8s version |
| `worker_nodes` | 3 | Number of worker nodes |

---

### Jenkins CI/CD Pipeline

#### Prerequisites

- Jenkins installed (Docker or Windows native)
- Plugins: Docker Pipeline, Kubernetes CLI, GitHub Integration, Terraform

#### Creating Pipeline Job

1. Click **New Item** → Name: `ecommerce-platform` → Select **Pipeline**
2. Configure:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: Your GitHub URL
   - Branch: `*/main`
   - Script Path: `Jenkinsfile`

#### Pipeline Stages

| Stage | Duration | Description |
|-------|----------|-------------|
| Checkout | ~5s | Clone repository |
| Build Docker Images | ~10-15min | Build all 6 services |
| Load Images to Kind | ~2-3min | Load images into cluster |
| Deploy Infrastructure | ~1-2min | Terraform apply |
| Deploy Kubernetes Resources | ~2min | kubectl apply manifests |
| Verify Deployments | ~2min | Wait for pods ready |

#### Triggering Builds

**Option A: Poll SCM (for local Jenkins)**
```
Build Triggers → Poll SCM → Schedule: * * * * *
```

**Option B: GitHub Webhooks (requires public URL)**
```
Payload URL: http://YOUR_JENKINS_URL:8080/github-webhook/
```

---

## 📁 Project Structure

```
ecommerce-platform/
├── kind-config.yaml                    # Kind cluster config (4 nodes)
├── ingress-patch.yaml                  # Ingress controller patch
├── docker-compose.yml                  # Local Docker Compose setup
├── Jenkinsfile                         # Jenkins pipeline definition
├── kubernetes/                         # All K8s manifests
│   ├── secrets.yaml                    # Database credentials
│   ├── storage.yaml                    # PersistentVolumeClaims
│   ├── databases.yaml                  # All database deployments
│   ├── auth.yaml                       # Auth service (3 replicas)
│   ├── product.yaml                    # Product service (3 replicas)
│   ├── order.yaml                      # Order service (3 replicas)
│   ├── payment.yaml                    # Payment service (3 replicas)
│   ├── recommendation.yaml             # ML service + infrastructure
│   ├── frontend.yaml                   # React frontend (3 replicas)
│   ├── ingress.yaml                    # NGINX ingress rules
│   └── monitoring-servicemonitor.yaml  # Prometheus ServiceMonitor
├── terraform/                          # Terraform IaC
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── scripts/
│   ├── seed_data.py                    # Creates products & users
│   ├── create_admin.py                 # Creates admin user
│   ├── automate_onboarding.py          # Full automation script
│   └── seed_products.sql               # SQL seed data
├── docs/                               # Documentation
│   ├── GENERAL_SYSTEM_REPORT.md
│   ├── PROMETHEUS_GRAFANA_GUIDE.md
│   ├── JENKINS_TERRAFORM_GUIDE.md
│   ├── AUTH_SERVICE_REPORT.md
│   ├── PRODUCT_SERVICE_REPORT.md
│   ├── ORDER_SERVICE_REPORT.md
│   ├── PAYMENT_SERVICE_REPORT.md
│   ├── ML_RECOMMENDATION_SERVICE_REPORT.md
│   ├── FRONTEND_SERVICE_REPORT.md
│   └── KUBERNETES_CLUSTER_REPORT.md
├── unified-frontend/                   # React frontend
├── ecommerce-platform-feature-auth-service/
├── ecommerce-platform-feature-order-service/
├── ecommerce-platform-feature-payment-service/
├── ecommerce-platform-feature-product-service/
└── ecommerce-platform-recommandation-system/   # ML recommendation engine
```

---

## 👥 Default Credentials

| User | Email | Password |
|------|-------|----------|
| **Admin** | admin@localhost.com | AdminPassword123! |
| Test User 1 | user1@example.com | Password123! |
| Test User 2 | user2@example.com | Password123! |
| ... | ... | ... |
| Test User 10 | user10@example.com | Password123! |

### Monitoring Credentials

| Service | Username | Password |
|---------|----------|----------|
| **Grafana** | admin | ydb3y0sF3ILb9ZfmQVintdMx9KOVOe1aaDxnHYN5 |

---

## 🔍 Troubleshooting

### Images Not Found (ErrImagePull)

```powershell
# Check if image exists locally
docker images | findstr "backend"

# Reload image into Kind
kind load docker-image <image-name>:<tag> --name magic-box
```

### 502 Bad Gateway

```powershell
# Check pod status
kubectl get pods

# View logs
kubectl logs -l app=<service-name>

# Restart deployment
kubectl rollout restart deployment/<service-name>
```

### Database Connection Issues

```powershell
# Check database pods
kubectl get pods | findstr "db"

# View database logs
kubectl logs deployment/product-db
```

### Pods Stuck in Pending

```powershell
kubectl describe pod POD_NAME
kubectl get events --sort-by='.lastTimestamp'
```

### Switch Kubectl Context

```powershell
# If you have multiple clusters
kubectl config use-context kind-magic-box
```

### Monitoring Issues

```powershell
# Pods not starting
kubectl describe pod -n monitoring <pod-name>
kubectl logs -n monitoring <pod-name>

# Prometheus not scraping
kubectl get servicemonitor -n monitoring
kubectl get svc <service-name> --show-labels
```

---

## 🔄 Code Update Workflow

When you modify code, follow these steps:

```powershell
# 1. Rebuild the image
docker build -t <image-name>:<tag> <dockerfile-path>

# 2. Load into Kind
kind load docker-image <image-name>:<tag> --name magic-box

# 3. Restart the deployment
kubectl rollout restart deployment/<deployment-name>
```

---

## 🧹 Cleanup

### Delete All Resources (Keep Cluster)

```powershell
kubectl delete -f kubernetes/
kubectl delete namespace ingress-nginx
kubectl delete namespace monitoring  # if monitoring was installed
```

### Delete Entire Cluster

```powershell
kind delete cluster --name magic-box
```

### Remove Docker Resources

```powershell
# Remove all unused images
docker system prune -a

# Remove specific images
docker rmi auth-backend:v3 product-backend:latest ...
```

---

## 📊 Quick Reference Commands

```powershell
# Cluster status
kubectl get nodes
kubectl get pods -A

# View logs
kubectl logs -f deployment/<name>

# Scale deployment
kubectl scale deployment/<name> --replicas=5

# Restart deployment
kubectl rollout restart deployment/<name>

# Port forward for debugging
kubectl port-forward svc/<service> 8080:80

# Exec into pod
kubectl exec -it <pod-name> -- /bin/sh
```

### Kind Commands

```powershell
kind create cluster --config kind-config.yaml --name magic-box
kind get clusters
kind delete cluster --name magic-box
kind load docker-image IMAGE --name magic-box
```

### Terraform Commands

```powershell
terraform init
terraform plan
terraform apply -auto-approve
terraform destroy -auto-approve
terraform output
```

### Helm Commands

```powershell
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install prometheus prometheus-community/kube-prometheus-stack -n monitoring
helm upgrade prometheus prometheus-community/kube-prometheus-stack -n monitoring
helm uninstall prometheus -n monitoring
```

---

## 📚 Additional Documentation

Detailed documentation is available in the `docs/` directory:

| Document | Description |
|----------|-------------|
| [GENERAL_SYSTEM_REPORT.md](docs/GENERAL_SYSTEM_REPORT.md) | Complete system overview |
| [PROMETHEUS_GRAFANA_GUIDE.md](docs/PROMETHEUS_GRAFANA_GUIDE.md) | Monitoring setup guide |
| [JENKINS_TERRAFORM_GUIDE.md](docs/JENKINS_TERRAFORM_GUIDE.md) | CI/CD and IaC guide |
| [AUTH_SERVICE_REPORT.md](docs/AUTH_SERVICE_REPORT.md) | Auth service details |
| [PRODUCT_SERVICE_REPORT.md](docs/PRODUCT_SERVICE_REPORT.md) | Product service details |
| [ORDER_SERVICE_REPORT.md](docs/ORDER_SERVICE_REPORT.md) | Order service details |
| [PAYMENT_SERVICE_REPORT.md](docs/PAYMENT_SERVICE_REPORT.md) | Payment service details |
| [ML_RECOMMENDATION_SERVICE_REPORT.md](docs/ML_RECOMMENDATION_SERVICE_REPORT.md) | ML recommendation engine details |
| [FRONTEND_SERVICE_REPORT.md](docs/FRONTEND_SERVICE_REPORT.md) | Frontend service details |
| [KUBERNETES_CLUSTER_REPORT.md](docs/KUBERNETES_CLUSTER_REPORT.md) | Cluster architecture |

---

## 📝 Changelog

### v19 - December 26, 2024

#### 🔧 Recommendation Service Improvements
- **Fixed**: Auto-training URL path (was calling external ingress path instead of internal API)
- **Fixed**: Milvus embedding count showing 0 - added `flush()` before counting entities
- **Added**: Auto-training trigger when user interactions reach 50+ threshold
- **Added**: `get_total_count()` method in InteractionRepository for training threshold check
- **Improved**: Event service now triggers NCF training automatically in background

#### 💳 Payment Service Fixes
- **Fixed**: Payment timeout caused by SMTP email blocking
- **Added**: 5-second timeout for email sending (non-blocking)
- **Improved**: Payment now completes even if email fails to send

#### 🎨 Frontend Enhancements
- Recommendations now display with badges (e.g., "Based on your interest in Electronics")
- Real-time updates every 30 seconds for personalized recommendations
- 12 recommendations returned per request with category diversity

#### 📊 Current Image Versions

| Service | Image Version |
|---------|---------------|
| Auth Backend | `auth-backend:v3` |
| Product Backend | `product-backend:latest` |
| Order Backend | `order-backend:latest` |
| Payment Backend | `payment-backend:latest` |
| **Recommendation Backend** | `recommendation-backend:v19` |
| Unified Frontend | `unified-frontend:v8` |

#### 📈 System Statistics
- **Products**: 430 synced and embedded
- **Product Embeddings**: 860 in Milvus
- **User Interactions**: 239+ tracked
- **NCF Model**: Auto-trains when threshold reached

---

## 📄 License

**MIT License** - Tdia-3 Team

---

**Last Updated:** January 7, 2026  
**Cluster:** Magic-Box (Kind v1.31.1)  
**Current Release:** v19
