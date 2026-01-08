# Auth Service - Technical Report

## Overview
The **Auth Service** handles user authentication, authorization, and user management for the e-commerce platform. Built with **FastAPI** and **PostgreSQL**.

---

## Architecture

```mermaid
graph TD
    A[Client] -->|HTTP| B[Auth Backend]
    B -->|SQLAlchemy| C[(PostgreSQL)]
    B -->|JWT| D[Token Store]
    B -->|SMTP| E[Email Server]
```

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| Framework | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 |
| ORM | SQLAlchemy (Async) |
| Authentication | JWT (OAuth2 Password Flow) |
| Password Hashing | Bcrypt |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/login/access-token` | Get JWT access token |
| `POST` | `/api/v1/users/signup` | Register new user |
| `GET` | `/api/v1/users/me` | Get current user profile |
| `PATCH` | `/api/v1/users/me` | Update current user |
| `GET` | `/api/v1/users/` | List all users (admin) |
| `DELETE` | `/api/v1/users/{id}` | Delete user (admin) |
| `POST` | `/api/v1/password-recovery/{email}` | Password recovery |
| `POST` | `/api/v1/reset-password/` | Reset password with token |
| `GET` | `/api/v1/messages/` | Get user inbox messages |
| `POST` | `/api/v1/messages/` | Send a message |

---

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    is_superuser BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Messages Table
```sql
CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER REFERENCES users(id),
    recipient_id INTEGER REFERENCES users(id),
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## JWT Token Structure

```json
{
  "sub": "1",           // User ID
  "email": "user@example.com",
  "is_superuser": false,
  "exp": 1735200000     // Expiration timestamp
}
```

**Token Lifetime**: 7 days (configurable)

---

## Authentication Flow

```mermaid
sequenceDiagram
    Client->>Auth Service: POST /login (email, password)
    Auth Service->>Database: Validate credentials
    Database-->>Auth Service: User data
    Auth Service->>Auth Service: Hash comparison
    Auth Service->>Auth Service: Generate JWT
    Auth Service-->>Client: {access_token, token_type}
    Client->>Other Services: Request + Authorization header
    Other Services->>Other Services: Validate JWT
```

---

## Kubernetes Deployment

| Resource | Value |
|----------|-------|
| Replicas | 3 |
| Image | `auth-backend:v3` |
| Port | 8000 |
| Database | `auth-db:5432` |
| Secrets | `db-secrets`, `app-secrets` |

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SECRET_KEY` - JWT signing secret
- `SMTP_*` - Email configuration

---

## File Structure
```
ecommerce-platform-auth-service/
├── app/
│   ├── main.py           # FastAPI app entry
│   ├── api/
│   │   └── v1/
│   │       ├── login.py  # Auth endpoints
│   │       ├── users.py  # User CRUD
│   │       └── messages.py
│   ├── core/
│   │   ├── config.py     # Settings
│   │   └── security.py   # Password/JWT utils
│   ├── models/           # SQLAlchemy models
│   ├── schemas/          # Pydantic schemas
│   └── db/               # Database config
├── Dockerfile
└── requirements.txt
```

---

## Key Features
- ✅ OAuth2 Password Flow authentication
- ✅ JWT-based stateless sessions
- ✅ Role-based access control (user/admin)
- ✅ Password recovery via email
- ✅ Internal messaging system
- ✅ Async database operations

