# Part 1: API Layer - Detailed Explanation

## What is the API Layer?

The **API Layer** is the **front door** of our recommendation system. When a user or another service needs recommendations, they send an HTTP request to our API. The API Layer:

1. **Receives** the request
2. **Validates** the input data
3. **Routes** it to the right handler
4. **Calls** the business logic (services)
5. **Formats** and returns the response

Think of it like a restaurant:
- The API is the **waiter** who takes orders
- The services are the **kitchen** that prepares the food
- The database is the **pantry** with ingredients

---

## Technology: FastAPI

We use **FastAPI** because:

| Feature | Benefit |
|---------|---------|
| **Async support** | Handle thousands of requests simultaneously |
| **Type hints** | Catch errors before runtime |
| **Auto documentation** | Swagger UI generated automatically |
| **Validation** | Input checked automatically via Pydantic |
| **Performance** | One of the fastest Python frameworks |

---

## How a Request Flows Through the System

```
1. Client sends: GET /api/v1/recommendations/user/user_001?limit=5
                              │
                              ▼
2. FastAPI validates: Is "limit" a number? Is it between 1-100?
                              │
                              ▼
3. Router finds: Which function handles "/recommendations/user/{id}"?
                              │
                              ▼
4. Dependencies injected: Database session created automatically
                              │
                              ▼
5. Handler runs: Calls RecommendationService.get_user_recommendations()
                              │
                              ▼
6. Response formatted: Pydantic converts Python objects to JSON
                              │
                              ▼
7. Client receives: JSON with recommendations
```

---

## Key Concepts Explained

### 1. Routers (Organizing Endpoints)

Instead of putting all endpoints in one file, we **group related endpoints** into routers:

| Router File | Endpoints | Purpose |
|-------------|-----------|---------|
| `recommendations.py` | `/user/{id}`, `/product/{id}` | Get recommendations |
| `trending.py` | `/trending` | Get popular products |
| `events.py` | `/events` | Log user interactions |
| `feedback.py` | `/feedback` | Capture user feedback |

**Example:** A simple endpoint definition
```python
@router.get("/recommendations/user/{user_id}")
async def get_user_recommendations(user_id: str, limit: int = 10):
    # Call service layer
    return await service.get_recommendations(user_id, limit)
```

The `@router.get()` decorator tells FastAPI: "When someone requests this URL with GET, run this function."

---

### 2. Pydantic Schemas (Data Validation)

**Problem:** How do we ensure clients send valid data?

**Solution:** Pydantic schemas define the expected structure and validate automatically.

**Example:** Defining what a recommendation looks like
```python
class RecommendationItem(BaseModel):
    product_id: str           # Required string
    score: float              # Required number
    reason: str = "For you"   # Optional with default
```

When a response is returned, FastAPI **automatically converts** this to JSON and **validates** all fields.

**Benefits:**
- Invalid data rejected with clear error messages
- IDE autocomplete works
- Documentation generated automatically

---

### 3. Dependency Injection (Automatic Setup)

**Problem:** Every endpoint needs a database connection. Do we repeat the setup code everywhere?

**Solution:** FastAPI's `Depends()` automatically provides dependencies.

**How it works:**
```python
async def get_user_recommendations(
    user_id: str,
    db: AsyncSession = Depends(get_db)  # ← Injected automatically!
):
    # db is ready to use - no setup code needed
```

The `get_db` function:
1. Creates a database session
2. Gives it to our function
3. Automatically closes it when done
4. Handles errors (rollback if something fails)

This keeps our endpoint code **clean and focused** on business logic.

---

### 4. Health and Readiness Endpoints

These are critical for **production deployments**:

| Endpoint | Purpose | What it checks |
|----------|---------|----------------|
| `/health` | "Is the service alive?" | Just returns OK |
| `/ready` | "Can it handle requests?" | Database, Redis, etc. |

**Why two endpoints?**
- A service can be **alive** (running) but **not ready** (still connecting to database)
- Load balancers use `/health` to know if pod is running
- Traffic routers use `/ready` to know if pod can accept requests

---

### 5. Error Handling

Instead of letting errors crash the API, we **catch and format them** consistently:

| Error | HTTP Code | Response |
|-------|-----------|----------|
| User not found | 404 | `{"code": "USER_NOT_FOUND", "message": "..."}` |
| Invalid input | 422 | `{"code": "VALIDATION_ERROR", "message": "..."}` |
| Server error | 500 | `{"code": "INTERNAL_ERROR", "message": "..."}` |

This helps frontend developers understand what went wrong and how to fix it.

---

## Our API Endpoints Summary

| Method | Endpoint | What it does |
|--------|----------|--------------|
| GET | `/health` | Check if service is alive |
| GET | `/ready` | Check if all dependencies are ready |
| GET | `/api/v1/recommendations/user/{id}` | Get personalized recommendations |
| GET | `/api/v1/recommendations/product/{id}` | Get similar products |
| GET | `/api/v1/trending` | Get trending products |
| POST | `/api/v1/events` | Log user interactions (view, click, purchase) |
| POST | `/api/v1/feedback` | Log feedback on recommendations |

---

## Key Files to Explore

| File | What you'll learn |
|------|-------------------|
| `main.py` | How the app starts and configures middleware |
| `src/api/v1/recommendations.py` | How recommendation endpoints work |
| `src/schemas/recommendation.py` | How request/response data is validated |

---

## Summary

The API Layer is responsible for:

1. **Receiving HTTP requests** from clients
2. **Validating input** using Pydantic schemas
3. **Routing requests** to appropriate handlers
4. **Injecting dependencies** like database sessions
5. **Calling services** for business logic
6. **Formatting responses** as JSON
7. **Handling errors** gracefully

It acts as a **clean interface** between the outside world and our recommendation engine, ensuring all data is valid before processing.
