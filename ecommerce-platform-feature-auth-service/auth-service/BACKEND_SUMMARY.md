# Full Stack FastAPI Application - Backend Summary

## Project Overview
This is a full-stack e-commerce application built with **FastAPI** (backend), **React + TypeScript** (frontend), **PostgreSQL** (database), and **SQLModel** (ORM). The application includes user authentication, role-based access control, and e-commerce features.

---

## Table of Contents
1. [Core Architecture](#core-architecture)
2. [Essential Libraries & Dependencies](#essential-libraries--dependencies)
3. [Database Models](#database-models)
4. [API Structure](#api-structure)
5. [Authentication & Security](#authentication--security)
6. [API Routes & Endpoints](#api-routes--endpoints)
7. [Key Features](#key-features)
8. [Configuration](#configuration)
9. [Database Migrations](#database-migrations)

---

## Core Architecture

### Technology Stack
```
Backend: FastAPI (Python web framework)
ORM: SQLModel (combines SQLAlchemy + Pydantic)
Database: PostgreSQL (with psycopg driver)
Authentication: JWT (JSON Web Tokens)
Password Hashing: bcrypt
API Documentation: OpenAPI/Swagger
Containerization: Docker + Docker Compose
```

### Project Structure
```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app instance & route mounting
│   ├── models.py            # SQLModel database models
│   ├── crud.py              # Database CRUD operations
│   ├── utils.py             # Utility functions
│   ├── initial_data.py      # Initial database seed data
│   ├── backend_pre_start.py # Pre-startup initialization
│   ├── tests_pre_start.py   # Test initialization
│   │
│   ├── api/
│   │   ├── main.py          # API router mounting
│   │   ├── deps.py          # Dependency injection (get_db, get_current_user)
│   │   └── routes/
│   │       ├── login.py      # Authentication endpoints
│   │       ├── users.py      # User CRUD endpoints
│   │       ├── items.py      # Item CRUD endpoints
│   │       └── utils.py      # Utility endpoints
│   │
│   ├── core/
│   │   ├── config.py        # Environment configuration
│   │   ├── db.py            # Database connection & session
│   │   ├── security.py      # JWT & password hashing utilities
│   │   └── __init__.py
│   │
│   ├── alembic/             # Database migration scripts
│   │   └── versions/        # Migration files
│   │
│   └── email-templates/     # Email templates
│
├── tests/                   # Test suite
├── pyproject.toml          # Python dependencies & project config
├── Dockerfile              # Docker image definition
├── run.py                  # Application entry point
└── alembic.ini            # Alembic migration configuration
```

---

## Essential Libraries & Dependencies

### Core FastAPI Stack
```python
fastapi==0.104.1              # Web framework
uvicorn==0.24.0              # ASGI server
sqlmodel==0.0.14             # ORM (SQLAlchemy + Pydantic)
sqlalchemy==2.0.23           # Database toolkit
psycopg[binary]==3.17.0      # PostgreSQL adapter
alembic==1.12.1              # Database migrations
```

### Authentication & Security
```python
python-jose[cryptography]==3.3.0  # JWT token handling
passlib[bcrypt]==1.7.4            # Password hashing
python-multipart==0.0.6           # Form parsing
```

### Validation & Serialization
```python
pydantic==2.5.0              # Data validation
pydantic-settings==2.1.0     # Configuration management
```

### Development & Testing
```python
pytest==7.4.3                # Testing framework
httpx==0.25.2                # HTTP client for testing
```

### Email & Utilities
```python
python-dotenv==1.0.0         # Environment variables
email-validator==2.1.0       # Email validation
```

---

## Database Models

### Core Models (SQLModel)

#### 1. **User Model**
```python
class UserBase(SQLModel):
    """Base user fields"""
    email: str                    # Unique email
    full_name: str | None = None  # User's full name
    is_active: bool = True        # Account active status
    is_superuser: bool = False    # Admin privileges

class UserCreate(UserBase):
    """User creation input"""
    password: str                 # Password (hashed before saving)

class User(UserBase, table=True):
    """Database User model"""
    __tablename__ = "user"
    id: int | None = Field(default=None, primary_key=True)
    hashed_password: str          # Bcrypt hashed password
    
    # Relationships
    items: list["Item"] = Relationship(back_populates="owner")
    profile: Optional["UserProfile"] = Relationship(back_populates="user")
    admin_logs: list["AdminLog"] = Relationship(back_populates="user")
```

#### 2. **Item Model**
```python
class ItemBase(SQLModel):
    """Base item fields"""
    title: str                    # Item title
    description: str | None = None # Description

class ItemCreate(ItemBase):
    """Item creation input"""
    pass

class Item(ItemBase, table=True):
    """Database Item model"""
    __tablename__ = "item"
    id: int | None = Field(default=None, primary_key=True)
    owner_id: int = Field(foreign_key="user.id")  # Owner reference
    
    # Relationships
    owner: User = Relationship(back_populates="items")
```

#### 3. **UserProfile Model**
```python
class UserProfileCreate(SQLModel):
    """User profile creation input"""
    bio: str | None = None
    phone: str | None = None

class UserProfile(UserProfileCreate, table=True):
    """Extended user profile"""
    __tablename__ = "user_profile"
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", unique=True)
    
    # Relationships
    user: User = Relationship(back_populates="profile")
    addresses: list["Address"] = Relationship(back_populates="profile")
```

#### 4. **Address Model**
```python
class Address(SQLModel, table=True):
    """User address information"""
    __tablename__ = "address"
    id: int | None = Field(default=None, primary_key=True)
    profile_id: int = Field(foreign_key="user_profile.id")
    street: str
    city: str
    country: str
    postal_code: str
    
    # Relationships
    profile: UserProfile = Relationship(back_populates="addresses")
```

#### 5. **AdminLog Model**
```python
class AdminLogBase(SQLModel):
    """Admin action logging"""
    action: str                    # Action description
    changes: dict | None = Field(default=None, sa_column=Column(JSON))  # JSON changes

class AdminLog(AdminLogBase, table=True):
    """Database admin log"""
    __tablename__ = "admin_log"
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    user: User = Relationship(back_populates="admin_logs")
```

---

## API Structure

### Main Application Setup (`app/main.py`)

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.main import api_router

# Create FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="Full Stack FastAPI Application"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix=settings.API_V1_STR)

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Welcome to Full Stack FastAPI"}
```

### Router Structure (`app/api/main.py`)

```python
from fastapi import APIRouter
from app.api.routes import login, users, items, utils

api_router = APIRouter()

# Mount sub-routers
api_router.include_router(
    login.router,
    tags=["login"]
)
api_router.include_router(
    users.router,
    prefix="/users",
    tags=["users"]
)
api_router.include_router(
    items.router,
    prefix="/items",
    tags=["items"]
)
api_router.include_router(
    utils.router,
    prefix="/utils",
    tags=["utils"]
)
```

---

## Authentication & Security

### Password Hashing (`app/core/security.py`)

```python
from passlib.context import CryptContext
from datetime import datetime, timedelta
from jose import JWTError, jwt
from app.core.config import settings

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    """Hash password using bcrypt"""
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plain password against hash"""
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt
```

### Dependency Injection (`app/api/deps.py`)

```python
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from app.core.db import get_session
from app.core.config import settings
from app.models import User

async def get_current_user(
    session: Session = Depends(get_session),
    token: str = Depends(oauth2_scheme)
) -> User:
    """Get currently authenticated user from JWT token"""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid credentials")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = session.query(User).filter(User.email == email).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

async def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Ensure user is active"""
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user
```

---

## API Routes & Endpoints

### 1. **Authentication Routes** (`/api/v1/login`)

```
POST /api/v1/login/access-token
├─ Input: OAuth2 credentials (email, password)
├─ Process: Verify user exists and password matches
└─ Output: {"access_token": "...", "token_type": "bearer"}

POST /api/v1/login/test-token
├─ Auth: Required (JWT)
├─ Input: None
└─ Output: Current user data
```

### 2. **User Routes** (`/api/v1/users`)

```
GET /api/v1/users
├─ Auth: Required (superuser)
├─ Query: skip (int), limit (int)
└─ Output: List of all users

GET /api/v1/users/me
├─ Auth: Required
├─ Input: None
└─ Output: Current user profile data

POST /api/v1/users/open
├─ Auth: Not required (public)
├─ Input: UserCreate (email, password, full_name)
└─ Output: Created user data

PUT /api/v1/users/{user_id}
├─ Auth: Required (own profile or superuser)
├─ Input: UserUpdate
└─ Output: Updated user data

DELETE /api/v1/users/{user_id}
├─ Auth: Required (superuser)
├─ Input: None
└─ Output: Success message
```

### 3. **Item Routes** (`/api/v1/items`)

```
GET /api/v1/items
├─ Auth: Required
├─ Query: skip (int), limit (int)
└─ Output: User's items

POST /api/v1/items
├─ Auth: Required
├─ Input: ItemCreate (title, description)
└─ Output: Created item

GET /api/v1/items/{item_id}
├─ Auth: Required
├─ Input: None
└─ Output: Item details

PUT /api/v1/items/{item_id}
├─ Auth: Required (owner or superuser)
├─ Input: ItemUpdate
└─ Output: Updated item

DELETE /api/v1/items/{item_id}
├─ Auth: Required (owner or superuser)
├─ Input: None
└─ Output: Success message
```

### 4. **User Profile Routes** (from UserSettings)

```
GET /api/v1/users/{user_id}/profile
├─ Auth: Required
└─ Output: User profile with addresses

PUT /api/v1/users/{user_id}/profile
├─ Auth: Required
└─ Output: Updated profile

POST /api/v1/users/{user_id}/addresses
├─ Auth: Required
├─ Input: Address data
└─ Output: Created address

PUT /api/v1/users/{user_id}/addresses/{address_id}
├─ Auth: Required
└─ Output: Updated address

DELETE /api/v1/users/{user_id}/addresses/{address_id}
├─ Auth: Required
└─ Output: Success message
```

### 5. **Utility Routes** (`/api/v1/utils`)

```
GET /api/v1/utils/health-check
├─ Auth: Not required
└─ Output: {"status": "healthy"}
```

---

## Key Features

### 1. **User Management**
- Registration and authentication with JWT tokens
- Password hashing with bcrypt
- Role-based access control (admin vs regular users)
- User profiles with extended information
- Address management for users

### 2. **Item Management**
- CRUD operations for items
- Owner-based access control
- Pagination support

### 3. **Admin Features**
- Admin-only endpoints for user management
- Admin log tracking for actions
- Superuser role identification

### 4. **Security**
- JWT-based authentication
- CORS configuration
- Password validation
- Role-based authorization
- HTTP exception handling

### 5. **Database**
- Automatic migration system (Alembic)
- Data validation at multiple levels
- Relationship management
- JSON field support for complex data

---

## Configuration

### Environment Variables (`app/core/config.py`)

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """Application configuration"""
    
    # API Configuration
    PROJECT_NAME: str = "Full Stack FastAPI Project"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str  # PostgreSQL connection string
    POSTGRES_SERVER: str
    POSTGRES_PORT: int
    POSTGRES_DB: str
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    
    # JWT/Security
    SECRET_KEY: str    # Signing key for JWT
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://frontend:80"
    ]
    
    # Email (SMTP)
    SMTP_HOST: str
    SMTP_PORT: int
    SMTP_USER: str
    SMTP_PASSWORD: str
    EMAILS_FROM_EMAIL: str
    SMTP_TLS: bool = True
    SMTP_SSL: bool = False
    
    # Admin
    FIRST_SUPERUSER: str = "admin@localhost.com"
    FIRST_SUPERUSER_PASSWORD: str
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
```

### Database Connection (`app/core/db.py`)

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Create engine
engine = create_engine(
    settings.DATABASE_URL,
    echo=False,  # Set to True for SQL logging
    future=True
)

# Session factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    expire_on_commit=False
)

def get_session():
    """Dependency for database session"""
    with SessionLocal() as session:
        yield session
```

---

## Database Migrations

### Alembic Setup

Alembic handles database schema changes with version control.

```bash
# Initialize migration
alembic revision --autogenerate -m "Add new table"

# Apply migrations
alembic upgrade head

# Rollback migration
alembic downgrade -1
```

### Migration Structure
```
alembic/
├── env.py              # Migration environment setup
├── script.py.mako      # Migration template
└── versions/
    └── 001_initial.py  # Migration files
```

---

## CRUD Operations Example (`app/crud.py`)

```python
from sqlalchemy.orm import Session
from app.models import User, Item
from app.core.security import get_password_hash

class CRUDUser:
    def create(self, db: Session, *, obj_in: UserCreate) -> User:
        """Create user"""
        db_obj = User(
            email=obj_in.email,
            hashed_password=get_password_hash(obj_in.password),
            full_name=obj_in.full_name,
        )
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def get_by_email(self, db: Session, email: str) -> User | None:
        """Get user by email"""
        return db.query(User).filter(User.email == email).first()

    def update(self, db: Session, *, db_obj: User, obj_in: UserUpdate) -> User:
        """Update user"""
        update_data = obj_in.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_obj, field, value)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def delete(self, db: Session, *, id: int) -> User:
        """Delete user"""
        obj = db.query(User).get(id)
        db.delete(obj)
        db.commit()
        return obj

crud_user = CRUDUser()
```

---

## Data Flow Example: User Registration

```
1. Frontend sends: POST /api/v1/users/open
   ├─ Email: user@example.com
   ├─ Password: plaintext123
   └─ Full Name: John Doe

2. Backend processes:
   ├─ Validate email format
   ├─ Check email doesn't exist
   ├─ Hash password with bcrypt
   ├─ Create User record in DB
   └─ Return user data (without password)

3. Frontend receives:
   ├─ User ID, email, full_name
   └─ Redirects to login page
```

---

## Data Flow Example: User Login

```
1. Frontend sends: POST /api/v1/login/access-token
   ├─ username: user@example.com
   └─ password: plaintext123

2. Backend processes:
   ├─ Find user by email
   ├─ Verify password with bcrypt
   ├─ Create JWT token (exp: 30 min)
   └─ Return access_token & token_type

3. Frontend stores token in localStorage
   └─ Includes in Authorization header for future requests

4. Protected endpoints verify:
   ├─ JWT is valid and not expired
   ├─ User exists in database
   └─ User is active
```

---

## Testing

### Test Structure
```
tests/
├── __init__.py
├── conftest.py             # Test configuration & fixtures
├── api/
│   └── routes/            # API endpoint tests
├── crud/
│   └── test_user.py       # CRUD operation tests
└── utils/
    └── user.py            # Test utilities
```

### Running Tests
```bash
# Run all tests
pytest

# Run specific file
pytest tests/crud/test_user.py

# Run with coverage
pytest --cov=app
```

---

## Running the Application

### Development
```bash
# Start backend (with hot reload)
cd backend
uvicorn app.main:app --reload

# Frontend will connect to: http://localhost:8000
```

### Production (Docker)
```bash
# Start all services
docker compose up -d

# Backend: http://localhost:8000
# Frontend: http://localhost:3000
# API Docs: http://localhost:8000/docs
```

### Initial Setup
```bash
# Run pre-start script (migrations + initial data)
python app/backend_pre_start.py

# Creates initial superuser
# Applies all database migrations
```

---

## API Documentation

Once running, access interactive API documentation:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

---

## Summary

This backend provides:
✅ Secure user authentication with JWT
✅ Database-backed user & item management
✅ Role-based access control
✅ RESTful API design
✅ Automatic API documentation
✅ Database migrations & versioning
✅ Docker containerization
✅ Extensible architecture for new features

The architecture follows FastAPI best practices with clear separation of concerns, dependency injection, and comprehensive error handling.
