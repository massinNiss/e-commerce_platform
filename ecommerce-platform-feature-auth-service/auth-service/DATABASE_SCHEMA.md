# Intelligent E-Commerce Database Schema

## Overview
This document outlines the suggested database schema for an intelligent e-commerce application with user authentication, product management, orders, payments, and admin functionality.

---

## Table Relationships Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER MANAGEMENT LAYER                       │
├─────────────────────────────────────────────────────────────────┤
│
├─ User (base table - already exists)
│  ├─ id (UUID)
│  ├─ email (unique)
│  ├─ hashed_password
│  ├─ is_active
│  ├─ is_superuser (admin flag)
│  ├─ email_verified
│  ├─ full_name
│  ├─ created_at
│  ├─ updated_at
│  └─ (other existing fields)
│
├─ UserProfile (new - customer profile extensions)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ phone_number
│  ├─ avatar_url
│  ├─ bio
│  ├─ preferred_language
│  ├─ created_at
│  └─ updated_at
│
├─ Address (new - multiple addresses per user)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ address_type (home/work/other)
│  ├─ street_address
│  ├─ city
│  ├─ state
│  ├─ postal_code
│  ├─ country
│  ├─ is_default
│  ├─ created_at
│  └─ updated_at
│
└─ AdminLog (new - audit trail for admin actions)
   ├─ id (UUID, PK)
   ├─ admin_user_id (FK to User)
   ├─ action (create/update/delete)
   ├─ entity_type (Product/Order/User)
   ├─ entity_id (UUID)
   ├─ changes (JSON)
   ├─ timestamp
   └─ ip_address

┌─────────────────────────────────────────────────────────────────┐
│                   PRODUCT MANAGEMENT LAYER                      │
├─────────────────────────────────────────────────────────────────┤
│
├─ Category (new)
│  ├─ id (UUID, PK)
│  ├─ name (unique)
│  ├─ slug (unique)
│  ├─ description
│  ├─ image_url
│  ├─ parent_category_id (FK to Category - for subcategories)
│  ├─ is_active
│  ├─ created_at
│  └─ updated_at
│
├─ Product (new)
│  ├─ id (UUID, PK)
│  ├─ category_id (FK to Category)
│  ├─ name
│  ├─ slug (unique)
│  ├─ description
│  ├─ short_description
│  ├─ price (decimal)
│  ├─ cost_price (decimal - for admin)
│  ├─ quantity_in_stock (integer)
│  ├─ sku (unique)
│  ├─ barcode
│  ├─ images (JSON array of URLs)
│  ├─ is_active
│  ├─ is_featured
│  ├─ average_rating (decimal)
│  ├─ total_reviews (integer)
│  ├─ meta_keywords
│  ├─ meta_description
│  ├─ created_at
│  ├─ updated_at
│  └─ deleted_at (soft delete)
│
├─ ProductVariant (new - for products with sizes, colors, etc.)
│  ├─ id (UUID, PK)
│  ├─ product_id (FK to Product)
│  ├─ variant_name (e.g., "Red - Large")
│  ├─ sku (unique)
│  ├─ price (decimal - override parent price)
│  ├─ quantity_in_stock
│  ├─ images (JSON)
│  ├─ created_at
│  └─ updated_at
│
├─ ProductReview (new - user reviews)
│  ├─ id (UUID, PK)
│  ├─ product_id (FK to Product)
│  ├─ user_id (FK to User)
│  ├─ rating (1-5)
│  ├─ title
│  ├─ review_text
│  ├─ is_verified_purchase
│  ├─ helpful_count
│  ├─ created_at
│  ├─ updated_at
│  └─ deleted_at (soft delete)
│
├─ ProductImage (new - multiple images per product)
│  ├─ id (UUID, PK)
│  ├─ product_id (FK to Product)
│  ├─ image_url
│  ├─ alt_text
│  ├─ display_order
│  ├─ created_at
│  └─ updated_at
│
├─ ProductTag (new - for filtering and search)
│  ├─ id (UUID, PK)
│  ├─ name (unique)
│  └─ color (for UI)
│
└─ ProductTagMapping (new - junction table)
   ├─ product_id (FK to Product)
   ├─ tag_id (FK to ProductTag)
   └─ PK (product_id, tag_id)

┌─────────────────────────────────────────────────────────────────┐
│                      CART & WISHLIST LAYER                      │
├─────────────────────────────────────────────────────────────────┤
│
├─ Cart (new)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ total_items
│  ├─ subtotal (decimal)
│  ├─ tax_amount (decimal)
│  ├─ discount_amount (decimal)
│  ├─ total (decimal)
│  ├─ coupon_code
│  ├─ created_at
│  ├─ updated_at
│  └─ abandoned_at
│
├─ CartItem (new)
│  ├─ id (UUID, PK)
│  ├─ cart_id (FK to Cart)
│  ├─ product_id (FK to Product)
│  ├─ product_variant_id (FK to ProductVariant, nullable)
│  ├─ quantity
│  ├─ unit_price (decimal)
│  ├─ subtotal (decimal)
│  ├─ created_at
│  └─ updated_at
│
├─ Wishlist (new)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ name (e.g., "Wedding", "Birthday")
│  ├─ is_public
│  ├─ created_at
│  └─ updated_at
│
└─ WishlistItem (new)
   ├─ id (UUID, PK)
   ├─ wishlist_id (FK to Wishlist)
   ├─ product_id (FK to Product)
   ├─ added_at
   └─ priority (low/medium/high)

┌─────────────────────────────────────────────────────────────────┐
│                      ORDER MANAGEMENT LAYER                     │
├─────────────────────────────────────────────────────────────────┤
│
├─ Order (new)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ order_number (unique, human-readable)
│  ├─ status (pending/confirmed/processing/shipped/delivered/cancelled)
│  ├─ subtotal (decimal)
│  ├─ tax_amount (decimal)
│  ├─ shipping_cost (decimal)
│  ├─ discount_amount (decimal)
│  ├─ total (decimal)
│  ├─ coupon_code
│  ├─ notes
│  ├─ shipping_address_id (FK to Address)
│  ├─ billing_address_id (FK to Address)
│  ├─ shipping_method (standard/express/overnight)
│  ├─ tracking_number
│  ├─ estimated_delivery_date
│  ├─ actual_delivery_date
│  ├─ created_at
│  ├─ updated_at
│  └─ completed_at
│
├─ OrderItem (new)
│  ├─ id (UUID, PK)
│  ├─ order_id (FK to Order)
│  ├─ product_id (FK to Product)
│  ├─ product_variant_id (FK to ProductVariant, nullable)
│  ├─ quantity
│  ├─ unit_price (decimal)
│  ├─ subtotal (decimal)
│  ├─ discount_amount (decimal)
│  └─ created_at
│
├─ OrderStatusHistory (new - audit trail)
│  ├─ id (UUID, PK)
│  ├─ order_id (FK to Order)
│  ├─ status (the status at this point)
│  ├─ notes
│  ├─ changed_at
│  └─ changed_by_user_id (FK to User)
│
└─ OrderReturn (new - returns management)
   ├─ id (UUID, PK)
   ├─ order_id (FK to Order)
   ├─ order_item_id (FK to OrderItem)
   ├─ reason (defective/wrong_item/not_as_described/changed_mind)
   ├─ status (pending/approved/rejected/received/refunded)
   ├─ quantity_returned
   ├─ refund_amount (decimal)
   ├─ created_at
   ├─ approved_at
   ├─ received_at
   └─ refunded_at

┌─────────────────────────────────────────────────────────────────┐
│                      PAYMENT LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│
├─ Payment (new)
│  ├─ id (UUID, PK)
│  ├─ order_id (FK to Order)
│  ├─ user_id (FK to User)
│  ├─ amount (decimal)
│  ├─ currency (USD, EUR, etc.)
│  ├─ status (pending/processing/completed/failed/refunded)
│  ├─ payment_method_id (FK to PaymentMethod)
│  ├─ payment_provider (stripe/paypal/square)
│  ├─ transaction_id (from provider)
│  ├─ gateway_response (JSON)
│  ├─ notes
│  ├─ created_at
│  ├─ completed_at
│  ├─ failed_at
│  └─ refunded_at
│
├─ PaymentMethod (new - saved payment methods)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ method_type (credit_card/debit_card/paypal/bank_transfer)
│  ├─ provider (stripe/paypal/square)
│  ├─ provider_payment_method_id (token from provider)
│  ├─ card_last_four (for cards)
│  ├─ card_brand (visa/mastercard/amex)
│  ├─ expiry_month
│  ├─ expiry_year
│  ├─ cardholder_name
│  ├─ is_default
│  ├─ is_active
│  ├─ created_at
│  └─ updated_at
│
├─ PaymentRefund (new - refund tracking)
│  ├─ id (UUID, PK)
│  ├─ payment_id (FK to Payment)
│  ├─ order_return_id (FK to OrderReturn, nullable)
│  ├─ amount (decimal)
│  ├─ reason
│  ├─ status (pending/processed/failed)
│  ├─ provider_refund_id
│  ├─ created_at
│  └─ processed_at
│
└─ Invoice (new)
   ├─ id (UUID, PK)
   ├─ order_id (FK to Order)
   ├─ invoice_number (unique)
   ├─ invoice_url
   ├─ subtotal (decimal)
   ├─ tax_amount (decimal)
   ├─ total (decimal)
   ├─ issued_at
   ├─ due_date
   ├─ paid_at
   └─ created_at

┌─────────────────────────────────────────────────────────────────┐
│                   INTELLIGENT FEATURES LAYER                    │
├─────────────────────────────────────────────────────────────────┤
│
├─ Recommendation (new - AI-generated recommendations)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ product_id (FK to Product)
│  ├─ recommendation_type (viewed_also_bought/frequently_bought_together/similar/trending)
│  ├─ score (0-1, confidence level)
│  ├─ reason_text
│  ├─ is_clicked
│  ├─ is_purchased
│  ├─ created_at
│  └─ expires_at
│
├─ UserBehavior (new - tracking for ML)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ event_type (product_view/product_click/add_to_cart/remove_from_cart/purchase)
│  ├─ product_id (FK to Product, nullable)
│  ├─ category_id (FK to Category, nullable)
│  ├─ duration_seconds (time spent)
│  ├─ metadata (JSON - device, referrer, etc.)
│  └─ timestamp
│
├─ SearchQuery (new - improve search & understand user intent)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User, nullable - for anonymous searches)
│  ├─ query (search term)
│  ├─ results_count
│  ├─ clicked_result_id (FK to Product, nullable)
│  ├─ timestamp
│  └─ session_id
│
└─ ProductAnalytics (new - daily aggregated stats)
   ├─ id (UUID, PK)
   ├─ product_id (FK to Product)
   ├─ date (date)
   ├─ views (integer)
   ├─ clicks (integer)
   ├─ adds_to_cart (integer)
   ├─ purchases (integer)
   ├─ conversion_rate (decimal)
   ├─ revenue (decimal)
   └─ created_at

┌─────────────────────────────────────────────────────────────────┐
│                   MARKETING & PROMOTIONS LAYER                  │
├─────────────────────────────────────────────────────────────────┤
│
├─ Coupon (new)
│  ├─ id (UUID, PK)
│  ├─ code (unique)
│  ├─ description
│  ├─ discount_type (percentage/fixed_amount)
│  ├─ discount_value (decimal)
│  ├─ max_discount_amount (decimal, nullable)
│  ├─ min_purchase_amount (decimal)
│  ├─ max_uses
│  ├─ current_uses
│  ├─ max_uses_per_user
│  ├─ applicable_categories (JSON array)
│  ├─ applicable_products (JSON array)
│  ├─ exclude_sale_items
│  ├─ start_date
│  ├─ end_date
│  ├─ is_active
│  ├─ created_by_user_id (FK to User)
│  ├─ created_at
│  └─ updated_at
│
├─ CouponUsage (new - track coupon usage)
│  ├─ id (UUID, PK)
│  ├─ coupon_id (FK to Coupon)
│  ├─ user_id (FK to User)
│  ├─ order_id (FK to Order, nullable)
│  ├─ discount_amount (decimal)
│  ├─ used_at
│  └─ reverted_at (if order was cancelled)
│
├─ Promotion (new - seasonal/flash sales)
│  ├─ id (UUID, PK)
│  ├─ name
│  ├─ description
│  ├─ promotion_type (flash_sale/seasonal/bundle/buy_one_get_one)
│  ├─ discount_type (percentage/fixed_amount)
│  ├─ discount_value (decimal)
│  ├─ applicable_categories (JSON)
│  ├─ applicable_products (JSON)
│  ├─ start_date
│  ├─ end_date
│  ├─ is_active
│  ├─ priority (higher = more prominent)
│  ├─ created_at
│  └─ updated_at
│
└─ Newsletter (new)
   ├─ id (UUID, PK)
   ├─ email
   ├─ user_id (FK to User, nullable)
   ├─ is_subscribed
   ├─ preferences (JSON - categories of interest)
   ├─ subscribed_at
   ├─ unsubscribed_at
   └─ created_at

┌─────────────────────────────────────────────────────────────────┐
│                   SYSTEM & CONFIGURATION LAYER                  │
├─────────────────────────────────────────────────────────────────┤
│
├─ SystemConfig (new - app settings)
│  ├─ id (UUID, PK)
│  ├─ config_key (unique)
│  ├─ config_value (JSON)
│  ├─ description
│  ├─ created_at
│  └─ updated_at
│
├─ NotificationLog (new)
│  ├─ id (UUID, PK)
│  ├─ user_id (FK to User)
│  ├─ notification_type (order_update/promotional/system)
│  ├─ channel (email/sms/push/in_app)
│  ├─ title
│  ├─ message
│  ├─ is_read
│  ├─ created_at
│  └─ read_at
│
└─ AuditLog (new - general audit trail)
   ├─ id (UUID, PK)
   ├─ user_id (FK to User)
   ├─ action (description)
   ├─ entity_type
   ├─ entity_id
   ├─ changes (JSON)
   ├─ ip_address
   ├─ user_agent
   └─ timestamp
```

---

## Table Details

### **Already Implemented**
- `User` - Base user table with admin support (is_superuser flag)
- `Item` - Your current item/product table (can be refactored into Product)

### **Authentication & User Management (Extend User)**
```sql
-- UserProfile
CREATE TABLE user_profile (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE,
    phone_number VARCHAR(20),
    avatar_url TEXT,
    bio TEXT,
    preferred_language VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE
);

-- Address (support multiple addresses per user)
CREATE TABLE address (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    address_type VARCHAR(20),  -- home, work, other
    street_address VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100),
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    INDEX (user_id)
);

-- AdminLog (audit trail)
CREATE TABLE admin_log (
    id UUID PRIMARY KEY,
    admin_user_id UUID NOT NULL,
    action VARCHAR(50),  -- create, update, delete
    entity_type VARCHAR(100),  -- Product, Order, User
    entity_id UUID,
    changes JSONB,  -- what changed
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    FOREIGN KEY (admin_user_id) REFERENCES "user"(id),
    INDEX (admin_user_id),
    INDEX (timestamp)
);
```

### **Product Management**
```sql
-- Category
CREATE TABLE category (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    parent_category_id UUID,  -- for subcategories
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (parent_category_id) REFERENCES category(id),
    INDEX (slug)
);

-- Product
CREATE TABLE product (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    short_description VARCHAR(500),
    price DECIMAL(10, 2) NOT NULL,
    cost_price DECIMAL(10, 2),
    quantity_in_stock INTEGER DEFAULT 0,
    sku VARCHAR(100) UNIQUE,
    barcode VARCHAR(100),
    images JSONB,  -- array of URLs
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    average_rating DECIMAL(3, 2) DEFAULT 0,
    total_reviews INTEGER DEFAULT 0,
    meta_keywords TEXT,
    meta_description VARCHAR(160),
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    deleted_at TIMESTAMP,  -- soft delete
    FOREIGN KEY (category_id) REFERENCES category(id),
    INDEX (slug),
    INDEX (sku),
    INDEX (created_at)
);

-- ProductVariant
CREATE TABLE product_variant (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL,
    variant_name VARCHAR(255),  -- e.g., "Red - Large"
    sku VARCHAR(100) UNIQUE,
    price DECIMAL(10, 2),
    quantity_in_stock INTEGER DEFAULT 0,
    images JSONB,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE,
    INDEX (product_id)
);

-- ProductReview
CREATE TABLE product_review (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL,
    user_id UUID NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(255),
    review_text TEXT,
    is_verified_purchase BOOLEAN DEFAULT false,
    helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    deleted_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES product(id),
    FOREIGN KEY (user_id) REFERENCES "user"(id),
    INDEX (product_id),
    INDEX (user_id)
);

-- ProductImage
CREATE TABLE product_image (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(255),
    display_order INTEGER,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE,
    INDEX (product_id)
);

-- ProductTag
CREATE TABLE product_tag (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    color VARCHAR(7),  -- hex color for UI
    created_at TIMESTAMP
);

-- ProductTagMapping (junction table)
CREATE TABLE product_tag_mapping (
    product_id UUID NOT NULL,
    tag_id UUID NOT NULL,
    PRIMARY KEY (product_id, tag_id),
    FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES product_tag(id) ON DELETE CASCADE
);
```

### **Shopping Cart & Wishlist**
```sql
-- Cart
CREATE TABLE cart (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE,  -- one cart per user
    total_items INTEGER DEFAULT 0,
    subtotal DECIMAL(12, 2) DEFAULT 0,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) DEFAULT 0,
    coupon_code VARCHAR(100),
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    abandoned_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    INDEX (user_id)
);

-- CartItem
CREATE TABLE cart_item (
    id UUID PRIMARY KEY,
    cart_id UUID NOT NULL,
    product_id UUID NOT NULL,
    product_variant_id UUID,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (cart_id) REFERENCES cart(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id),
    FOREIGN KEY (product_variant_id) REFERENCES product_variant(id),
    INDEX (cart_id)
);

-- Wishlist
CREATE TABLE wishlist (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    name VARCHAR(255) DEFAULT 'My Wishlist',
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    INDEX (user_id)
);

-- WishlistItem
CREATE TABLE wishlist_item (
    id UUID PRIMARY KEY,
    wishlist_id UUID NOT NULL,
    product_id UUID NOT NULL,
    priority VARCHAR(20) DEFAULT 'medium',  -- low, medium, high
    added_at TIMESTAMP,
    FOREIGN KEY (wishlist_id) REFERENCES wishlist(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id),
    UNIQUE (wishlist_id, product_id)
);
```

### **Orders**
```sql
-- Order
CREATE TABLE "order" (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    order_number VARCHAR(50) NOT NULL UNIQUE,  -- human-readable
    status VARCHAR(50) DEFAULT 'pending',  -- pending, confirmed, processing, shipped, delivered, cancelled
    subtotal DECIMAL(12, 2) NOT NULL,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    shipping_cost DECIMAL(12, 2) DEFAULT 0,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL,
    coupon_code VARCHAR(100),
    notes TEXT,
    shipping_address_id UUID,
    billing_address_id UUID,
    shipping_method VARCHAR(50),  -- standard, express, overnight
    tracking_number VARCHAR(100),
    estimated_delivery_date DATE,
    actual_delivery_date DATE,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    completed_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id),
    FOREIGN KEY (shipping_address_id) REFERENCES address(id),
    FOREIGN KEY (billing_address_id) REFERENCES address(id),
    INDEX (user_id),
    INDEX (order_number),
    INDEX (status)
);

-- OrderItem
CREATE TABLE order_item (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL,
    product_id UUID NOT NULL,
    product_variant_id UUID,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    created_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES "order"(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id),
    FOREIGN KEY (product_variant_id) REFERENCES product_variant(id),
    INDEX (order_id)
);

-- OrderStatusHistory
CREATE TABLE order_status_history (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL,
    notes TEXT,
    changed_by_user_id UUID,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES "order"(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by_user_id) REFERENCES "user"(id),
    INDEX (order_id)
);

-- OrderReturn
CREATE TABLE order_return (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL,
    order_item_id UUID NOT NULL,
    reason VARCHAR(100),  -- defective, wrong_item, not_as_described, changed_mind
    status VARCHAR(50) DEFAULT 'pending',  -- pending, approved, rejected, received, refunded
    quantity_returned INTEGER NOT NULL,
    refund_amount DECIMAL(12, 2),
    created_at TIMESTAMP,
    approved_at TIMESTAMP,
    received_at TIMESTAMP,
    refunded_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES "order"(id),
    FOREIGN KEY (order_item_id) REFERENCES order_item(id),
    INDEX (order_id)
);
```

### **Payments**
```sql
-- PaymentMethod
CREATE TABLE payment_method (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    method_type VARCHAR(50),  -- credit_card, debit_card, paypal, bank_transfer
    provider VARCHAR(50),  -- stripe, paypal, square
    provider_payment_method_id TEXT,  -- token from provider
    card_last_four VARCHAR(4),
    card_brand VARCHAR(50),  -- visa, mastercard, amex
    expiry_month INTEGER,
    expiry_year INTEGER,
    cardholder_name VARCHAR(255),
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    INDEX (user_id)
);

-- Payment
CREATE TABLE payment (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL,
    user_id UUID NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(50) DEFAULT 'pending',  -- pending, processing, completed, failed, refunded
    payment_method_id UUID,
    payment_provider VARCHAR(50),  -- stripe, paypal, square
    transaction_id VARCHAR(255),
    gateway_response JSONB,
    notes TEXT,
    created_at TIMESTAMP,
    completed_at TIMESTAMP,
    failed_at TIMESTAMP,
    refunded_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES "order"(id),
    FOREIGN KEY (user_id) REFERENCES "user"(id),
    FOREIGN KEY (payment_method_id) REFERENCES payment_method(id),
    INDEX (order_id),
    INDEX (user_id),
    INDEX (status)
);

-- PaymentRefund
CREATE TABLE payment_refund (
    id UUID PRIMARY KEY,
    payment_id UUID NOT NULL,
    order_return_id UUID,
    amount DECIMAL(12, 2) NOT NULL,
    reason VARCHAR(255),
    status VARCHAR(50) DEFAULT 'pending',  -- pending, processed, failed
    provider_refund_id VARCHAR(255),
    created_at TIMESTAMP,
    processed_at TIMESTAMP,
    FOREIGN KEY (payment_id) REFERENCES payment(id),
    FOREIGN KEY (order_return_id) REFERENCES order_return(id),
    INDEX (payment_id)
);

-- Invoice
CREATE TABLE invoice (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL UNIQUE,
    invoice_number VARCHAR(100) NOT NULL UNIQUE,
    invoice_url TEXT,
    subtotal DECIMAL(12, 2),
    tax_amount DECIMAL(12, 2),
    total DECIMAL(12, 2),
    issued_at TIMESTAMP,
    due_date DATE,
    paid_at TIMESTAMP,
    created_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES "order"(id),
    INDEX (invoice_number)
);
```

### **Intelligent Features (AI/ML)**
```sql
-- Recommendation (personalized product recommendations)
CREATE TABLE recommendation (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    product_id UUID NOT NULL,
    recommendation_type VARCHAR(100),  -- viewed_also_bought, frequently_bought_together, similar, trending
    score DECIMAL(3, 2),  -- 0-1 confidence level
    reason_text VARCHAR(255),
    is_clicked BOOLEAN DEFAULT false,
    is_purchased BOOLEAN DEFAULT false,
    created_at TIMESTAMP,
    expires_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id),
    INDEX (user_id),
    INDEX (expires_at)
);

-- UserBehavior (tracking for ML models)
CREATE TABLE user_behavior (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    event_type VARCHAR(50),  -- product_view, product_click, add_to_cart, remove_from_cart, purchase
    product_id UUID,
    category_id UUID,
    duration_seconds INTEGER,
    metadata JSONB,  -- device, referrer, etc
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id),
    FOREIGN KEY (category_id) REFERENCES category(id),
    INDEX (user_id),
    INDEX (timestamp),
    INDEX (event_type)
);

-- SearchQuery (understand user intent & improve search)
CREATE TABLE search_query (
    id UUID PRIMARY KEY,
    user_id UUID,  -- nullable for anonymous searches
    query VARCHAR(255) NOT NULL,
    results_count INTEGER,
    clicked_result_id UUID,  -- which product they clicked
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_id VARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE SET NULL,
    FOREIGN KEY (clicked_result_id) REFERENCES product(id),
    INDEX (user_id),
    INDEX (timestamp)
);

-- ProductAnalytics (daily aggregated stats)
CREATE TABLE product_analytics (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL,
    date DATE NOT NULL,
    views INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    adds_to_cart INTEGER DEFAULT 0,
    purchases INTEGER DEFAULT 0,
    conversion_rate DECIMAL(5, 2),
    revenue DECIMAL(12, 2),
    created_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES product(id),
    UNIQUE (product_id, date),
    INDEX (date)
);
```

### **Marketing & Promotions**
```sql
-- Coupon (discount codes)
CREATE TABLE coupon (
    id UUID PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    discount_type VARCHAR(50),  -- percentage, fixed_amount
    discount_value DECIMAL(12, 2) NOT NULL,
    max_discount_amount DECIMAL(12, 2),
    min_purchase_amount DECIMAL(12, 2) DEFAULT 0,
    max_uses INTEGER,
    current_uses INTEGER DEFAULT 0,
    max_uses_per_user INTEGER,
    applicable_categories JSONB,  -- array of category IDs
    applicable_products JSONB,  -- array of product IDs
    exclude_sale_items BOOLEAN DEFAULT false,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_by_user_id UUID,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (created_by_user_id) REFERENCES "user"(id),
    INDEX (code),
    INDEX (is_active)
);

-- CouponUsage (track coupon usage)
CREATE TABLE coupon_usage (
    id UUID PRIMARY KEY,
    coupon_id UUID NOT NULL,
    user_id UUID NOT NULL,
    order_id UUID,
    discount_amount DECIMAL(12, 2),
    used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reverted_at TIMESTAMP,
    FOREIGN KEY (coupon_id) REFERENCES coupon(id),
    FOREIGN KEY (user_id) REFERENCES "user"(id),
    FOREIGN KEY (order_id) REFERENCES "order"(id),
    INDEX (coupon_id),
    INDEX (user_id)
);

-- Promotion (seasonal/flash sales)
CREATE TABLE promotion (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    promotion_type VARCHAR(50),  -- flash_sale, seasonal, bundle, buy_one_get_one
    discount_type VARCHAR(50),  -- percentage, fixed_amount
    discount_value DECIMAL(12, 2) NOT NULL,
    applicable_categories JSONB,
    applicable_products JSONB,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    INDEX (is_active),
    INDEX (start_date)
);

-- Newsletter
CREATE TABLE newsletter (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    user_id UUID,
    is_subscribed BOOLEAN DEFAULT true,
    preferences JSONB,  -- categories of interest
    subscribed_at TIMESTAMP,
    unsubscribed_at TIMESTAMP,
    created_at TIMESTAMP,
    UNIQUE (email),
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE SET NULL,
    INDEX (email),
    INDEX (is_subscribed)
);
```

### **System & Configuration**
```sql
-- SystemConfig
CREATE TABLE system_config (
    id UUID PRIMARY KEY,
    config_key VARCHAR(255) NOT NULL UNIQUE,
    config_value JSONB,
    description TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    INDEX (config_key)
);

-- NotificationLog
CREATE TABLE notification_log (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    notification_type VARCHAR(50),  -- order_update, promotional, system
    channel VARCHAR(50),  -- email, sms, push, in_app
    title VARCHAR(255),
    message TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP,
    read_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    INDEX (user_id),
    INDEX (is_read)
);

-- AuditLog (general audit trail)
CREATE TABLE audit_log (
    id UUID PRIMARY KEY,
    user_id UUID,
    action VARCHAR(255) NOT NULL,
    entity_type VARCHAR(100),
    entity_id UUID,
    changes JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE SET NULL,
    INDEX (user_id),
    INDEX (timestamp),
    INDEX (entity_type)
);
```

---

## Key Relationships Summary

| Table | Related To | Relationship |
|-------|-----------|--------------|
| UserProfile | User | 1:1 |
| Address | User | 1:N |
| Category | Category | 1:N (self-referential for subcategories) |
| Product | Category | N:1 |
| ProductVariant | Product | 1:N |
| ProductReview | Product, User | N:1, N:1 |
| ProductImage | Product | 1:N |
| ProductTagMapping | Product, ProductTag | N:N |
| Cart | User | 1:1 |
| CartItem | Cart, Product, ProductVariant | N:1, N:1, N:1 |
| Wishlist | User | 1:N |
| WishlistItem | Wishlist, Product | N:1, N:1 |
| Order | User, Address | N:1, N:1 |
| OrderItem | Order, Product, ProductVariant | N:1, N:1, N:1 |
| OrderReturn | Order, OrderItem | N:1, 1:1 |
| PaymentMethod | User | 1:N |
| Payment | Order, User, PaymentMethod | N:1, N:1, N:1 |
| PaymentRefund | Payment, OrderReturn | N:1, 1:N |
| Invoice | Order | 1:1 |
| Recommendation | User, Product | N:1, N:1 |
| UserBehavior | User, Product, Category | N:1, N:1, N:1 |
| SearchQuery | User, Product | N:1, N:1 |
| ProductAnalytics | Product | N:1 |
| CouponUsage | Coupon, User, Order | N:1, N:1, N:1 |
| Promotion | - | Independent |
| Newsletter | User | N:1 |

---

## Design Considerations

### 1. **Scalability**
- Indexes on frequently queried columns (user_id, product_id, timestamps)
- Soft deletes on sensitive data (products, reviews)
- JSONB for flexible nested data (analytics, configurations)

### 2. **Data Integrity**
- Foreign keys with CASCADE delete for dependent records
- UNIQUE constraints on codes, emails, SKUs
- Check constraints on valid values (rating 1-5)

### 3. **Performance**
- Denormalized fields (totals in Order, cart calculations)
- ProductAnalytics table for pre-aggregated stats
- Indexes on filter and sort columns

### 4. **Intelligence (AI/ML)**
- UserBehavior table captures every interaction
- ProductAnalytics tracks trends
- Recommendation table stores AI model outputs
- SearchQuery logs for NLP analysis

### 5. **Multi-tenancy Ready**
- All tables support multiple users
- Proper isolation with user_id foreign keys
- AdminLog and AuditLog for compliance

### 6. **Extensibility**
- JSONB columns for metadata (products, payments)
- Config table for feature flags
- Tag system for flexible categorization

---

## Migration Path (Optional)

If you have existing data in your `Item` table:

1. Create new `Product` table alongside `Item`
2. Migrate data from `Item` to `Product`
3. Create product-related tables
4. Update foreign keys and relationships
5. Drop `Item` table once migration is complete

---

## Notes

- All IDs use UUID for better security and distributed systems
- Timestamps are UTC
- Soft deletes allow data recovery and audit trails
- JSONB fields allow flexible schema without migrations
- Consider partitioning large tables (UserBehavior, AuditLog) by date in the future
- Implement row-level security in PostgreSQL for multi-tenant isolation
- Add triggers for auto-updating timestamps and order number generation
