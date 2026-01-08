# Part 3: Data Layer - Detailed Explanation

## What is the Data Layer?

The **Data Layer** is the memory of our system. It stores everything:
- Who are our users?
- What products do we have?
- What did users do (view, click, purchase)?
- What recommendations did we show?

Without the Data Layer, the recommendation engine would forget everything after each request!

---

## Three Types of Storage

We use three different databases, each optimized for a specific purpose:

```
┌───────────────────────────────────────────────────────────────┐
│                    APPLICATION LAYER                          │
│                                                               │
│  "I need user history"  "Is this cached?"  "Find similar"     │
│          │                    │                   │           │
└──────────┼────────────────────┼───────────────────┼───────────┘
           ▼                    ▼                   ▼
    ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
    │ PostgreSQL  │     │   Redis     │     │   Milvus    │
    │             │     │             │     │             │
    │ "Permanent  │     │ "Fast       │     │ "Find       │
    │  storage"   │     │  cache"     │     │  similar"   │
    │             │     │             │     │             │
    │ Structured  │     │ Key-Value   │     │ Vectors     │
    │ data        │     │ (temp)      │     │ (embeddings)│
    └─────────────┘     └─────────────┘     └─────────────┘
```

| Database | What it stores | Speed | Persistence |
|----------|---------------|-------|-------------|
| **PostgreSQL** | Users, products, interactions | Fast | Permanent |
| **Redis** | Cached recommendations, trending | Very fast | Temporary |
| **Milvus** | Product vectors (embeddings) | Fast | Permanent |

---

## 1. PostgreSQL: The Main Database

### What is PostgreSQL?

PostgreSQL is a **relational database**—it stores data in tables with rows and columns, similar to Excel spreadsheets but much more powerful.

### Our Tables

```
┌─────────────┐         ┌─────────────────┐         ┌─────────────┐
│   USERS     │         │  INTERACTIONS   │         │  PRODUCTS   │
├─────────────┤         ├─────────────────┤         ├─────────────┤
│ id          │◄───────│ user_id          │        │ id           │ 
│ external_id │         │ product_id      │────────►│ external_id │
│ email       │         │ type (view,buy) │         │ name        │
│ preferences │         │ weight          │         │ description │
│ created_at  │         │ extra_data      │         │ category    │
└─────────────┘         │ created_at      │         │ price       │
                        └─────────────────┘         └─────────────┘
```

### Table: Users

Stores user information synced from the Auth Service.

| Column | Purpose |
|--------|---------|
| `id` | Internal unique identifier (UUID) |
| `external_id` | ID from the Auth Service (links systems together) |
| `preferences` | User settings stored as JSON (flexible) |

### Table: Products

Stores product catalog synced from the Product Service.

| Column | Purpose |
|--------|---------|
| `external_id` | ID from the Product Service |
| `name`, `description` | Used to generate embeddings |
| `category`, `brand` | For filtering and grouping |
| `embedding_id` | Links to Milvus vector storage |

### Table: Interactions

**The most important table!** Stores every user action.

| Column | Purpose |
|--------|---------|
| `user_id`, `product_id` | Who did what to which product |
| `interaction_type` | What they did: view, click, purchase, etc. |
| `weight` | Importance score (purchase = 5, view = 1) |
| `extra_data` | Additional info: session, device, source |

**Example Data:**
| user_id | product_id | type | weight |
|---------|------------|------|--------|
| user_001 | prod_555 | view | 1.0 |
| user_001 | prod_555 | cart | 3.0 |
| user_001 | prod_555 | purchase | 5.0 |

This history shows a typical **purchase funnel**: view → cart → buy.

---

## 2. Redis: The Speed Boost

### What is Redis?

Redis is an **in-memory database**—it stores data in RAM, making it incredibly fast (sub-millisecond responses).

### Why Do We Need It?

**Problem:** Generating recommendations is computationally expensive. If we recalculate for every request, the API would be slow.

**Solution:** Cache the results! Store recommendations in Redis after calculating them.

### Our Caching Strategy

| Key Pattern | Data | TTL (Time to Live) |
|-------------|------|-------------------|
| `recommendations:{user}:{context}` | User's recommendations | 1 hour |
| `similar:{product}` | Similar products | 24 hours |
| `trending:global` | Trending products | 30 minutes |
| `trending:category:{name}` | Category trending | 30 minutes |

### Cache Flow

```
User requests recommendations
         │
         ▼
┌────────────────────────────────┐
│ Check Redis: Is it cached?     │
└─────────────┬──────────────────┘
              │
       ┌──────┴──────┐
       │             │
   CACHE HIT     CACHE MISS
       │             │
       ▼             ▼
Return cached   Calculate fresh
(instant!)      recommendations
                     │
                     ▼
              Store in Redis
              (for next request)
                     │
                     ▼
              Return to user
```

### Cache Invalidation

When a user does something new (views a product), their cached recommendations become **outdated**. We **invalidate** (delete) their cache so the next request calculates fresh recommendations.

**Trade-off:**
- More invalidation = fresher results but slower
- Less invalidation = faster but potentially stale

We invalidate when users make **significant interactions** (cart, purchase, favorite).

---

## 3. Milvus: Vector Similarity Search

### What is Milvus?

Milvus is a **vector database**—it's optimized for storing and searching high-dimensional vectors (like our product embeddings).

### Why Not Just PostgreSQL?

**Problem:** Finding similar products means comparing vectors (384 numbers each). Traditional databases are slow at this.

**Example:** To find products similar to product X:
1. Get X's vector: `[0.23, 0.87, 0.12, ..., 0.45]` (384 numbers)
2. Compare to EVERY product's vector
3. Calculate similarity score for each
4. Sort and return top matches

With 100,000 products, that's 100,000 comparisons × 384 operations = 38.4 million calculations!

**Solution:** Milvus uses **Approximate Nearest Neighbor (ANN)** algorithms that don't check every product—they intelligently find similar ones in milliseconds.

### How It Works (Simplified)

1. **Indexing:** Milvus organizes vectors into clusters
2. **Search:** Instead of checking all products, check only nearby clusters
3. **Result:** ~99% accuracy in ~1% of the time

### Our Collections

| Collection | What it stores | Purpose |
|------------|----------------|---------|
| `product_embeddings` | 384-dim vectors for each product | Find similar products |
| `user_embeddings` | 384-dim vectors for user profiles | Find similar users |

---

## 4. The Repository Pattern

### What is a Repository?

A **repository** is a class that handles all database operations for a specific entity. It acts as a **translator** between our code and the database.

### Why Use Repositories?

**Without repositories:**
```python
# Database code mixed with business logic
async def get_recommendations(user_id):
    # SQL query directly in controller
    result = await db.execute("SELECT * FROM users WHERE id = ?", user_id)
    user = result.fetchone()
    # ... more SQL mixed in
```

**With repositories:**
```python
# Clean separation
async def get_recommendations(user_id):
    user = await user_repository.get_by_id(user_id)
    interactions = await interaction_repository.get_user_history(user_id)
    # Business logic only - no SQL
```

**Benefits:**
- **Cleaner code:** Business logic stays focused
- **Testability:** Easy to mock repositories for testing
- **Reusability:** Same queries used across different services
- **Maintainability:** Change database without changing business code

---

## Data Flow: Complete Picture

### When User Views a Product

```
User views product on website
         │
         ▼
Frontend sends: POST /api/v1/events
{
  "user_id": "user_001",
  "product_id": "prod_555",
  "event_type": "view"
}
         │
         ▼
┌──────────────────────────────── ┐
│ 1. Validate event data          │
│ 2. Get or create user (Postgres)│
│ 3. Get or create product        │
│ 4. Log interaction (Postgres)   │
│ 5. Invalidate user cache (Redis)│
└──────────────────────────────── ┘
```

### When Getting Recommendations

```
Frontend requests: GET /recommendations/user/user_001
         │
         ▼
┌─────────────────────────────── ┐
│ 1. Check Redis cache           │
│    → If hit, return immediately│
└─────────────┬──────────────────┘
              │ (cache miss)
              ▼
┌────────────────────────────────┐
│ 2. Load user (PostgreSQL)      │
│ 3. Load interaction history    │
│ 4. Load candidate products     │
└─────────────┬──────────────────┘
              │
              ▼
┌────────────────────────────────┐
│ 5. Get product vectors (Milvus)│
│ 6. Calculate similarity        │
└─────────────┬──────────────────┘
              │
              ▼
┌────────────────────────────────┐
│ 7. Hybrid model scores products│
│ 8. Sort and pick top 10        │
└─────────────┬──────────────────┘
              │
              ▼
┌────────────────────────────────┐
│ 9. Cache result (Redis)        │
│ 10. Return to user             │
└────────────────────────────────┘
```

---

## Key Takeaways

| Concept | What it means | Why it matters |
|---------|---------------|----------------|
| **PostgreSQL** | Permanent structured storage | Reliable source of truth |
| **Redis** | Fast temporary cache | Quick responses, reduced load |
| **Milvus** | Vector similarity search | Find similar products fast |
| **Repositories** | Data access abstraction | Clean, testable code |
| **Cache Invalidation** | Delete outdated cache | Fresh recommendations |
| **TTL (Time to Live)** | Auto-expire cached data | Balance freshness vs speed |

---

## Key Files to Explore

| File | What you'll learn |
|------|-------------------|
| `src/models/database.py` | Database connection setup |
| `src/models/interaction.py` | Interaction types and weights |
| `src/repositories/interaction_repository.py` | Query patterns |
| `src/integrations/redis_client.py` | Caching operations |
| `src/integrations/milvus_client.py` | Vector search operations |
