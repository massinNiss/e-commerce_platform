# Frontend Service - Complete Technical Report

## Executive Summary

The Frontend (`unified-frontend`) is a React-based single-page application (SPA) that provides the user interface for the e-commerce platform. It communicates with all backend microservices via the NGINX Ingress Controller and offers features including product browsing, shopping cart, checkout, user authentication, order history, and personalized recommendations.

---

## Service Identity

| Property | Value |
|----------|-------|
| **Service Name** | unified-frontend |
| **Technology Stack** | React 18, Vite, React Router |
| **Container Image** | unified-frontend:v5 |
| **Port** | 80 (NGINX serving static files) |
| **Build Tool** | Vite |
| **Source Path** | `unified-frontend/` |

---

## What This Frontend Does

The Frontend provides:

1. **Product Catalog**: Browse, search, and filter products
2. **Product Details**: View individual product information
3. **Shopping Cart**: Add/remove items, manage quantities
4. **User Authentication**: Login, signup, password recovery
5. **Checkout**: Payment and order creation flow
6. **Order History**: View past orders and their status
7. **Personalized Recommendations**: Display ML-powered suggestions
8. **Admin Panel**: Manage products, orders, users (admin only)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                       Browser                                │
│  ├── React Application (SPA)                                │
│  ├── React Router (Client-side routing)                     │
│  └── Context API (State management)                         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   NGINX Ingress Controller                   │
│  Routing:                                                   │
│  ├── /                    → unified-frontend (static)       │
│  ├── /api/auth/*          → auth-backend:8000               │
│  ├── /api/products/*      → product-backend:5000            │
│  ├── /api/orders/*        → order-backend:5001              │
│  ├── /api/payments/*      → payment-backend:5002            │
│  └── /api/recommendations/* → recommendation-backend:8000  │
└─────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ Auth Service │    │ Product Svc  │    │ Payment Svc  │
└──────────────┘    └──────────────┘    └──────────────┘
          │                   │                   │
          ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ Order Svc    │    │ Recommend.   │    │              │
└──────────────┘    │ Service      │    │              │
                    └──────────────┘    └──────────────┘
```

---

## Page Structure

| Route | Page Component | Description |
|-------|----------------|-------------|
| `/` | HomePage | Featured products, recommendations |
| `/products` | ProductsPage | Product catalog with filters |
| `/products/:id` | ProductDetailPage | Single product view |
| `/categories` | CategoriesPage | Browse by category |
| `/cart` | CartPage | Shopping cart |
| `/checkout` | CheckoutPage | Payment and shipping |
| `/orders` | OrdersPage | User's order history |
| `/login` | LoginPage | User login |
| `/signup` | SignupPage | User registration |
| `/forgot-password` | ForgotPasswordPage | Password recovery |
| `/reset-password` | ResetPasswordPage | Reset password |
| `/recommendations` | RecommendationsPage | Personalized suggestions |
| `/admin` | AdminPage | Admin dashboard |

---

## State Management

### AuthContext

Manages user authentication state:

```javascript
const AuthContext = {
    user: {
        id: "uuid",
        email: "user@example.com",
        full_name: "John Doe",
        is_superuser: false
    },
    token: "jwt_token",
    isAuthenticated: true,
    login: (email, password) => {...},
    logout: () => {...},
    signup: (email, password, name) => {...}
}
```

### CartContext

Manages shopping cart state:

```javascript
const CartContext = {
    items: [
        { id: 609, name: "Gaming Mouse", price: 59.99, quantity: 2 }
    ],
    total: 119.98,
    addToCart: (product) => {...},
    removeFromCart: (productId) => {...},
    updateQuantity: (productId, quantity) => {...},
    clearCart: () => {...}
}
```

---

## API Communication

### API Service Configuration

```javascript
// src/services/api.js
const API_BASE = '/api';

export const authAPI = {
    login: (email, password) => 
        fetch(`${API_BASE}/auth/v1/login/access-token`, {...}),
    signup: (data) => 
        fetch(`${API_BASE}/auth/v1/users/signup`, {...}),
    getMe: () => 
        fetch(`${API_BASE}/auth/v1/users/me`, {...})
};

export const productAPI = {
    getProducts: (params) => 
        fetch(`${API_BASE}/products?${params}`),
    getProduct: (id) => 
        fetch(`${API_BASE}/products/${id}`),
    getCategories: () => 
        fetch(`${API_BASE}/products/categories`)
};

export const orderAPI = {
    createOrder: (order) => 
        fetch(`${API_BASE}/orders`, {...}),
    getOrders: (userId) => 
        fetch(`${API_BASE}/orders/user/${userId}`)
};

export const paymentAPI = {
    processPayment: (paymentData) => 
        fetch(`${API_BASE}/payments/process`, {...})
};

export const recommendationAPI = {
    getRecommendations: (userId) => 
        fetch(`${API_BASE}/recommendations/user/${userId}`),
    trackEvent: (event) => 
        fetch(`${API_BASE}/recommendations/events`, {...})
};
```

---

## Key User Flows

### 1. Checkout Flow

```
1. User clicks "Checkout" in cart
   └── Navigate to /checkout

2. User enters shipping information
   └── Form validation

3. User enters payment details
   └── Card number, expiry, CVV

4. Submit payment
   └── POST /api/payments/process
   └── Wait for response

5. If payment succeeds:
   └── POST /api/orders with status="paid"
   └── Track purchase events to recommendations
   └── Clear cart
   └── Show confirmation

6. If payment fails:
   └── Show error message
   └── Allow retry
```

### 2. Authentication Flow

```
1. User clicks "Login"
2. Enter email/password
3. POST /api/auth/v1/login/access-token
4. Receive JWT token
5. Store in localStorage
6. Update AuthContext
7. Redirect to previous page
```

### 3. Recommendation Display Flow

```
1. User logs in or visits homepage
2. GET /api/recommendations/user/{userId}
3. Receive personalized recommendations with badges
4. Display products with badges:
   - "Based on your interest in Electronics"
   - "Similar to items you've viewed"
   - "Trending now"
5. User clicks product → Track event
6. POST /api/recommendations/events
```

---

## Component Architecture

### File Structure

```
unified-frontend/
├── Dockerfile
├── nginx.conf              # NGINX configuration
├── package.json
├── vite.config.js
├── index.html
└── src/
    ├── main.jsx            # Entry point
    ├── App.jsx             # Router configuration
    ├── index.css           # Global styles
    ├── context/
    │   ├── AuthContext.jsx # Authentication state
    │   └── CartContext.jsx # Cart state
    ├── components/
    │   ├── Navbar.jsx      # Navigation bar
    │   ├── ProductCard.jsx # Product display card
    │   ├── CartItem.jsx    # Cart item component
    │   └── Footer.jsx      # Footer component
    ├── pages/
    │   ├── HomePage.jsx
    │   ├── ProductsPage.jsx
    │   ├── ProductDetailPage.jsx
    │   ├── CategoriesPage.jsx
    │   ├── CartPage.jsx
    │   ├── CheckoutPage.jsx
    │   ├── OrdersPage.jsx
    │   ├── LoginPage.jsx
    │   ├── SignupPage.jsx
    │   ├── RecommendationsPage.jsx
    │   └── AdminPage.jsx
    └── services/
        └── api.js          # API wrappers
```

---

## Order Status Display

The frontend displays order status with colored badges:

```javascript
const statusConfig = {
    processing: { 
        color: '#f59e0b', 
        bg: '#fef3c7', 
        icon: Clock, 
        label: 'Processing' 
    },
    paid: { 
        color: '#22c55e', 
        bg: '#dcfce7', 
        icon: CheckCircle, 
        label: 'Paid' 
    },
    shipped: { 
        color: '#3b82f6', 
        bg: '#dbeafe', 
        icon: Package, 
        label: 'Shipped' 
    },
    delivered: { 
        color: '#22c55e', 
        bg: '#dcfce7', 
        icon: CheckCircle, 
        label: 'Delivered' 
    },
    cancelled: { 
        color: '#ef4444', 
        bg: '#fee2e2', 
        icon: XCircle, 
        label: 'Cancelled' 
    }
};
```

---

## Recommendation Badge Display

The frontend displays recommendation badges as shown by the API:

```javascript
// RecommendationsPage.jsx
const BadgeColors = {
    "Based on your interest in": "bg-blue-100 text-blue-800",
    "Similar to items": "bg-purple-100 text-purple-800",
    "Popular with similar": "bg-green-100 text-green-800",
    "Trending now": "bg-orange-100 text-orange-800",
    "New arrival": "bg-yellow-100 text-yellow-800"
};

// Render badge
<span className={`badge ${BadgeColors[reason]}`}>
    {reason}
</span>
```

---

## Environment Variables

The frontend uses build-time environment variables:

| Variable | Purpose | Value |
|----------|---------|-------|
| VITE_AUTH_API_URL | Auth API base | /api/auth |
| VITE_PRODUCT_API_URL | Product API base | /api/products |
| VITE_ORDER_API_URL | Order API base | /api/orders |
| VITE_PAYMENT_API_URL | Payment API base | /api/payments |
| VITE_RECOMMENDATION_API_URL | Recommendation API | /api/recommendations |

---

## Build Process

### Development

```bash
npm install
npm run dev   # Starts Vite dev server on port 5173
```

### Production

```bash
npm run build  # Creates dist/ folder
# dist/ is served by NGINX in container
```

### Docker Build

```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: unified-frontend
spec:
  replicas: 1
  selector:
    matchLabels:
      app: unified-frontend
  template:
    metadata:
      labels:
        app: unified-frontend
    spec:
      containers:
      - name: unified-frontend
        image: unified-frontend:v5
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: unified-frontend
spec:
  selector:
    app: unified-frontend
  ports:
  - port: 80
    targetPort: 80
```

---

## NGINX Configuration

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # Handle SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy (if needed locally)
    location /api/ {
        proxy_pass http://localhost:8080/;
    }
}
```

---

## Common Issues and Troubleshooting

### Issue: Blank page after login

**Cause**: JWT token not stored correctly
**Solution**: Check localStorage, verify token format

### Issue: "Network Error" on API calls

**Cause**: NGINX ingress not routing correctly
**Solution**: Check ingress configuration, verify pod connectivity

### Issue: Cart lost on refresh

**Cause**: Cart not persisted to localStorage
**Solution**: CartContext should persist to localStorage

### Issue: Recommendations not showing

**Cause**: User not logged in or no user_id sent
**Solution**: Ensure user.id is extracted from JWT and sent to API

---

## Key Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| react | ^18.x | UI framework |
| react-router-dom | ^6.x | Client-side routing |
| lucide-react | * | Icons |
| vite | ^5.x | Build tool |

---

## UI Design System

| Element | Style |
|---------|-------|
| Primary Color | #3b82f6 (Blue) |
| Success Color | #22c55e (Green) |
| Error Color | #ef4444 (Red) |
| Warning Color | #f59e0b (Orange) |
| Font | Inter, system-ui |
| Border Radius | 8px |
| Card Shadow | 0 4px 6px rgba(0,0,0,0.1) |

---

*Report Version: 2.0 | Last Updated: 2025-12-25*
