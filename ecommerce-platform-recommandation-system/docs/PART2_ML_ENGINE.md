# Part 2: ML/Recommendation Engine - Detailed Explanation

## What is the Recommendation Engine?

The **Recommendation Engine** is the brain of our system. It answers the question: *"What products should we show this user?"*

Instead of showing random products, we use **Machine Learning** to predict what each user is most likely to want. This increases:
- **User satisfaction** (they find what they need faster)
- **Conversion rates** (more views → more purchases)
- **Engagement** (users spend more time on the platform)

---

## The 3-Layer Architecture

We don't rely on just one method. We combine **three different approaches**, each with its own strengths:

```
┌─────────────────────────────────────────────────────────┐
│          LAYER 3: HYBRID ENSEMBLE                       │
│     Combines all signals with smart weights             │
│                                                         │
│  Final = α×Content + β×Collaborative + γ×Pop + δ×Fresh  │
└──────────────────────────┬──────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
┌─────────────────┐ ┌─────────────┐ ┌─────────────────┐
│ LAYER 1         │ │ LAYER 2     │ │ SIGNALS         │
│ Content-Based   │ │Collaborative│ │ Popularity      │
│                 │ │ Filtering   │ │ Freshness       │
│ "Similar to     │ │ "Users like │ │ "What's hot"    │
│  what you liked"│ │  you liked" │ │ "What's new"    │
└─────────────────┘ └─────────────┘ └─────────────────┘
```

---

## Layer 1: Content-Based Filtering

### The Idea

> "If you liked **blue running shoes**, you might like **other running shoes** or **blue sneakers**."

Content-based filtering finds products **similar to what the user has interacted with**.

### How It Works

**Step 1: Convert Products to Vectors**

We use **Sentence-BERT**, a pre-trained AI model that converts text into numbers (vectors).

| Product | Text | Vector (simplified) |
|---------|------|---------------------|
| Running Shoes | "Blue Nike running shoes for marathon" | [0.8, 0.2, 0.5, ...] |
| Hiking Boots | "Brown waterproof hiking boots" | [0.3, 0.7, 0.1, ...] |

Products with similar descriptions have **similar vectors**.

**Step 2: Build User Profile**

We average the vectors of products the user interacted with, weighted by interaction type:

| Interaction | Weight | Reasoning |
|-------------|--------|-----------|
| View | 1.0 | Mild interest |
| Click | 2.0 | More interest |
| Add to cart | 3.0 | Strong intent |
| Favorite | 4.0 | Explicit like |
| Purchase | 5.0 | Strongest signal |

**Step 3: Find Similar Products**

Compare the user's profile vector to all product vectors. The closest ones become recommendations.

### Strengths & Weaknesses

| ✅ Strengths | ❌ Weaknesses |
|--------------|---------------|
| Works immediately (no training needed) | Only recommends similar items |
| Explainable ("similar to your interests") | No discovery of new categories |
| Works for new users (if they have 1+ interaction) | Depends on product descriptions |

---

## Layer 2: Collaborative Filtering

### The Idea

> "Users who bought **X** also bought **Y**."

Collaborative filtering finds patterns across **all users' behavior**, not just product features.

### How It Works

Imagine a table of all users and products:

| | Product A | Product B | Product C | Product D |
|---|---|---|---|---|
| User 1 | ✓ bought | ✓ bought | | |
| User 2 | ✓ bought | ✓ bought | | |
| User 3 | | | ✓ bought | ✓ bought |
| **You** | ✓ bought | ? | | |

**Pattern:** Users 1 and 2 both bought A and B. Since you bought A, you might like B too!

### Neural Collaborative Filtering (NCF)

We use a **neural network** to learn these patterns:

1. **User Embedding**: Converts user ID → vector of preferences
2. **Item Embedding**: Converts product ID → vector of characteristics
3. **Neural Network**: Learns complex patterns between users and items
4. **Output**: Probability that user will like the item (0 to 1)

### Why NCF?

Traditional methods (like matrix factorization) only capture **linear patterns**. NCF uses neural networks to capture **non-linear, complex relationships**.

### Strengths & Weaknesses

| ✅ Strengths | ❌ Weaknesses |
|--------------|---------------|
| Discovers unexpected recommendations | Needs lots of data to train |
| Learns from collective behavior | Cold start for new users/products |
| Can find cross-category patterns | Requires periodic retraining |

---

## Layer 3: Hybrid Ensemble

### The Idea

> "Don't put all eggs in one basket."

Each method has weaknesses. By **combining them**, we get the best of all worlds.

### The Formula

```
Final Score = α × Content Score
            + β × Collaborative Score
            + γ × Popularity Score
            + δ × Freshness Score

Where α + β + γ + δ = 1.0
```

### Additional Signals

**Popularity Score**: How many people interacted with this product recently?
- Helps surface trending items that might not appear in personalized results

**Freshness Score**: How new is this product?
- Gives a boost to new arrivals so they get discovered
- Uses exponential decay: new products score high, old products score low

### Dynamic Weight Adjustment (Cold Start Handling)

**Key insight**: Different users need different strategies.

| User Type | Content | Collaborative | Popularity | Freshness |
|-----------|---------|---------------|------------|-----------|
| **New user** (0-5 interactions) | 40% | 10% | 35% | 15% |
| **Warming up** (5-20 interactions) | 35% | 25% | 25% | 15% |
| **Active user** (20+ interactions) | 30% | 45% | 15% | 10% |

**Why?**
- **New users**: We don't have enough data for collaborative filtering, so rely more on what's popular and content similarity
- **Active users**: We have rich history, so trust the collaborative model more

---

## How Recommendations Are Generated

```
User requests recommendations
         │
         ▼
┌────────────────────────────┐
│ 1. Load user's history     │
│    (last 100 interactions) │
└─────────────┬──────────────┘
              │
              ▼
┌────────────────────────────┐
│ 2. Count interactions      │
│    → Determine user stage  │
│    → Set dynamic weights   │
└─────────────┬──────────────┘
              │
    ┌─────────┴─────────┐
    ▼                   ▼
┌────────────┐   ┌────────────┐
│ Content    │   │ Collaborative│
│ Model      │   │ Model       │
│            │   │             │
│ Score each │   │ Score each  │
│ product    │   │ product     │
└─────┬──────┘   └──────┬─────┘
      │                 │
      └────────┬────────┘
               ▼
┌────────────────────────────┐
│ 3. Combine scores          │
│    + Add popularity        │
│    + Add freshness         │
└─────────────┬──────────────┘
              │
              ▼
┌────────────────────────────┐
│ 4. Sort by final score     │
│ 5. Return top 10           │
└────────────────────────────┘
```

---

## Generating Explanation Text

We don't just recommend—we explain **why**:

| Condition | Reason Shown |
|-----------|--------------|
| Content score > 0.6 | "Similar to your interests" |
| Collaborative score > 0.6 | "Popular with similar users" |
| Popularity > 0.7 | "Trending now" |
| Created < 7 days ago | "New arrival" |
| Default | "Recommended for you" |

This builds **user trust** and helps them understand recommendations.

---

## Why We Don't Train Models Now

The collaborative filtering model **needs real user data** to work:

| Data Type | What We Have Now | What We Need |
|-----------|------------------|--------------|
| Users | Randomly generated | Real users with real behavior |
| Interactions | Random assignments | Real patterns (bought together) |
| Time period | Instant mock data | 2+ weeks of real activity |

**Training on fake data = Learning fake patterns = Wrong recommendations**

The good news: **Content-based, popularity, and freshness work immediately** without training!

---

## Key Takeaways

| Layer | Method | Needs Training? | Works Now? |
|-------|--------|-----------------|------------|
| 1 | Content-Based | ❌ No (uses pre-trained BERT) | ✅ Yes |
| 2 | Collaborative | ✅ Yes (needs real data) | ⏸️ Uses defaults |
| 3 | Hybrid | ❌ No | ✅ Yes |
| - | Popularity | ❌ No | ✅ Yes |
| - | Freshness | ❌ No | ✅ Yes |

---

## Key Files to Explore

| File | What you'll learn |
|------|-------------------|
| `src/ml/models/hybrid_model.py` | How weights are combined |
| `src/ml/models/content_based.py` | User profile computation |
| `src/ml/embeddings/text_embedder.py` | How text becomes vectors |
