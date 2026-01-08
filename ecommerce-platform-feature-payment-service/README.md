# Payment Processing Microservice

A robust, containerized Payment Processing Microservice built with **FastAPI** (Backend) and **React** (Frontend). It features a premium UI, secure payment flow, email notifications, and transaction history.

## 🚀 Features

-   **Premium UI**: Glassmorphism design, smooth animations (Framer Motion), and responsive layout.
-   **Payment Processing**:
    -   Credit Card visualization and validation.
    -   Mock Payment Gateway integration.
    -   Transaction recording (Payments, Transactions, Refunds).
-   **User Features**:
    -   **Login**: Mock authentication flow.
    -   **Cart**: Product summary and checkout.
    -   **History**: View past transactions with status and details.
-   **Notifications**: Email confirmation upon successful payment (via SMTP).
-   **Infrastructure**:
    -   **Docker**: Fully containerized backend and frontend.
    -   **Kubernetes**: Ready for deployment with K8s manifests.
    -   **Database**: SQLite (Dev) / PostgreSQL (Prod ready).

## 🛠️ Tech Stack

-   **Backend**: Python 3.11, FastAPI, SQLAlchemy (Async), Pydantic, Alembic.
-   **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Axios.
-   **DevOps**: Docker, Docker Compose, Kubernetes.

## 🏁 Getting Started

### Prerequisites

-   Docker & Docker Compose
-   Node.js 18+ (for local dev)
-   Python 3.11+ (for local dev)

### 🐳 Run with Docker (Recommended)

The easiest way to run the entire stack is using Docker Compose.

1.  **Configure Environment**:
    -   Open `payment-service-backend/.env`.
    -   Add your Gmail credentials (required for emails):
        ```env
        MAIL_USERNAME=your.email@gmail.com
        MAIL_PASSWORD=your-app-password
        MAIL_FROM=your.email@gmail.com
        ```

2.  **Start Services**:
    ```bash
    docker-compose up --build
    ```

3.  **Access the App**:
    -   **Frontend**: [http://localhost:3000](http://localhost:3000)
    -   **Backend API**: [http://localhost:8000/docs](http://localhost:8000/docs)

### ☸️ Kubernetes Deployment

To deploy to a Kubernetes cluster (e.g., Minikube, EKS, GKE):

1.  **Build Images**:
    ```bash
    docker build -t payment-service-backend:latest ./payment-service-backend
    docker build -t payment-service-frontend:latest ./payment-service-frontend
    ```

2.  **Apply Secrets**:
    *Edit `k8s/payment/secrets.yaml` with your base64 encoded credentials first.*
    ```bash
    kubectl apply -f k8s/payment/secrets.yaml
    ```

3.  **Deploy Services**:
    ```bash
    kubectl apply -f k8s/payment/deployment.yaml
    kubectl apply -f k8s/payment/service.yaml
    ```

4.  **Access**:
    -   Use `kubectl get services` to find the external IP or port.

## 🔗 Microservices Integration

To link this service with others (e.g., Order Service, Auth Service) in Kubernetes:

1.  **Service Discovery**:
    -   Kubernetes provides DNS records for services.
    -   The backend is accessible at `http://payment-service:8000` within the cluster.

2.  **Environment Variables**:
    -   Configure other services to point to this URL.
    -   Example in Order Service:
        ```yaml
        env:
          - name: PAYMENT_SERVICE_URL
            value: "http://payment-service:8000"
        ```

3.  **API Communication**:
    -   Use HTTP/REST calls to interact with endpoints like `/payments/` and `/payments/user/{id}`.

## 📂 Project Structure

```
.
├── docker-compose.yml          # Docker composition
├── k8s/                        # Kubernetes manifests
├── payment-service-backend/    # FastAPI Application
│   ├── app/                    # Source code
│   ├── tests/                  # Tests
│   ├── Dockerfile              # Backend Docker image
│   └── pyproject.toml          # Python dependencies
└── payment-service-frontend/   # React Application
    ├── src/                    # Source code
    ├── Dockerfile              # Frontend Docker image
    └── package.json            # Node dependencies
```
