"""
Database seed script

Creates sample data for testing the recommendation system.

Usage:
    python scripts/seed_data.py
    python scripts/seed_data.py --users 100 --products 500
"""

import argparse
import asyncio
import random
import sys
from datetime import datetime, timedelta
from pathlib import Path
from uuid import uuid4

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from src.core.logging import setup_logging, get_logger
from src.models.database import async_session_factory, init_db
from src.repositories.user_repository import UserRepository
from src.repositories.product_repository import ProductRepository
from src.repositories.interaction_repository import InteractionRepository
from src.ml.embeddings.product_embedder import product_embedder
from src.integrations.milvus_client import milvus_client

logger = get_logger(__name__)

# Sample data
CATEGORIES = [
    "Electronics", "Clothing", "Home & Garden", "Sports & Outdoors", "Books",
    "Toys & Games", "Beauty & Personal Care", "Automotive", "Food & Grocery", "Health & Wellness",
    "Jewelry & Accessories", "Office Supplies", "Pet Supplies", "Baby Products"
]

BRANDS = [
    "TechPro", "StyleMax", "HomeEssentials", "SportZone", "PageTurner",
    "FunWorld", "GlowUp", "AutoParts", "FreshMarket", "VitalLife",
    "GemCraft", "OfficeHub", "PetLove", "BabyJoy", "EliteGear",
    "NatureLine", "UrbanStyle", "ComfortPlus", "PowerTech", "EcoFriendly"
]

PRODUCT_TEMPLATES = [
    # Electronics
    {"name": "Wireless Bluetooth Headphones", "category": "Electronics", "price": 79.99, "description": "Premium sound quality with active noise cancellation and 30-hour battery life"},
    {"name": "Smart Watch Ultra", "category": "Electronics", "price": 299.99, "description": "Advanced fitness tracking, GPS, heart rate monitor with AMOLED display"},
    {"name": "4K Ultra HD Smart TV 55\"", "category": "Electronics", "price": 599.99, "description": "Crystal clear display with HDR10+ and built-in streaming apps"},
    {"name": "Laptop Stand Aluminum", "category": "Electronics", "price": 49.99, "description": "Ergonomic adjustable stand for laptops 11-17 inches"},
    {"name": "Wireless Gaming Mouse", "category": "Electronics", "price": 69.99, "description": "16000 DPI optical sensor with RGB lighting and programmable buttons"},
    {"name": "Portable Bluetooth Speaker", "category": "Electronics", "price": 89.99, "description": "Waterproof speaker with 360-degree sound and 20-hour playtime"},
    {"name": "USB-C Hub Multiport", "category": "Electronics", "price": 45.99, "description": "7-in-1 adapter with HDMI, USB 3.0, SD card reader"},
    {"name": "Mechanical Gaming Keyboard", "category": "Electronics", "price": 129.99, "description": "Cherry MX switches with per-key RGB and macro support"},
    
    # Clothing
    {"name": "Cotton T-Shirt Classic Fit", "category": "Clothing", "price": 24.99, "description": "100% organic cotton, breathable and comfortable for everyday wear"},
    {"name": "Denim Jeans Slim Fit", "category": "Clothing", "price": 59.99, "description": "Premium stretch denim with modern slim fit silhouette"},
    {"name": "Winter Jacket Waterproof", "category": "Clothing", "price": 129.99, "description": "Insulated jacket with windproof membrane and detachable hood"},
    {"name": "Running Sneakers Pro", "category": "Clothing", "price": 89.99, "description": "Lightweight running shoes with responsive cushioning"},
    {"name": "Casual Hoodie Fleece", "category": "Clothing", "price": 54.99, "description": "Soft fleece interior with kangaroo pocket"},
    {"name": "Formal Dress Shirt", "category": "Clothing", "price": 44.99, "description": "Wrinkle-resistant cotton blend for professional wear"},
    
    # Home & Garden
    {"name": "Garden Tool Set 5-Piece", "category": "Home & Garden", "price": 45.99, "description": "Durable steel tools with ergonomic handles"},
    {"name": "Indoor Plant Pot Ceramic", "category": "Home & Garden", "price": 19.99, "description": "Modern minimalist design with drainage hole"},
    {"name": "LED Desk Lamp Adjustable", "category": "Home & Garden", "price": 34.99, "description": "Touch dimmer with 5 brightness levels and USB charging port"},
    {"name": "Air Purifier HEPA Filter", "category": "Home & Garden", "price": 149.99, "description": "Removes 99.97% of airborne particles, covers 400 sq ft"},
    {"name": "Smart Thermostat WiFi", "category": "Home & Garden", "price": 179.99, "description": "Energy-saving programmable thermostat with app control"},
    {"name": "Bedding Set Queen Size", "category": "Home & Garden", "price": 79.99, "description": "Soft microfiber sheets with deep pocket fitted sheet"},
    
    # Sports & Outdoors
    {"name": "Yoga Mat Premium", "category": "Sports & Outdoors", "price": 29.99, "description": "Extra thick 6mm non-slip surface for all yoga styles"},
    {"name": "Dumbbell Set Adjustable", "category": "Sports & Outdoors", "price": 149.99, "description": "5-52.5 lbs adjustable weights with quick-change mechanism"},
    {"name": "Camping Tent 4-Person", "category": "Sports & Outdoors", "price": 199.99, "description": "Waterproof tent with easy setup and ventilation windows"},
    {"name": "Hiking Backpack 40L", "category": "Sports & Outdoors", "price": 89.99, "description": "Lightweight backpack with hydration bladder compatibility"},
    {"name": "Fitness Resistance Bands", "category": "Sports & Outdoors", "price": 24.99, "description": "Set of 5 bands with different resistance levels"},
    
    # Books
    {"name": "Bestselling Fiction Novel", "category": "Books", "price": 14.99, "description": "Award-winning novel with gripping storyline"},
    {"name": "Cookbook International Cuisine", "category": "Books", "price": 24.99, "description": "200+ recipes from around the world with step-by-step photos"},
    {"name": "Self-Improvement Guide", "category": "Books", "price": 19.99, "description": "Practical strategies for personal growth and productivity"},
    {"name": "Programming Python Advanced", "category": "Books", "price": 49.99, "description": "Comprehensive guide to advanced Python programming"},
    
    # Beauty & Personal Care
    {"name": "Face Moisturizer SPF30", "category": "Beauty & Personal Care", "price": 22.99, "description": "Daily hydrating lotion with sun protection"},
    {"name": "Hair Styling Kit", "category": "Beauty & Personal Care", "price": 39.99, "description": "Complete set with dryer, straightener, and curling wand"},
    {"name": "Shaving Kit Premium", "category": "Beauty & Personal Care", "price": 34.99, "description": "Safety razor with brush and artisan shaving soap"},
    
    # Health & Wellness
    {"name": "Vitamin D3 Supplements", "category": "Health & Wellness", "price": 15.99, "description": "High potency 5000 IU, 180 softgels"},
    {"name": "Protein Powder Whey", "category": "Health & Wellness", "price": 44.99, "description": "25g protein per serving, chocolate flavor, 2lb container"},
    {"name": "Blood Pressure Monitor", "category": "Health & Wellness", "price": 49.99, "description": "Digital arm cuff monitor with memory storage"},
    
    # Toys & Games
    {"name": "Building Blocks Set 500pc", "category": "Toys & Games", "price": 39.99, "description": "Compatible with major brands, promotes creativity"},
    {"name": "Board Game Strategy", "category": "Toys & Games", "price": 34.99, "description": "Award-winning game for 2-4 players, ages 10+"},
    {"name": "Remote Control Car", "category": "Toys & Games", "price": 59.99, "description": "High-speed RC car with rechargeable battery"},
    
    # Pet Supplies
    {"name": "Dog Food Premium 30lb", "category": "Pet Supplies", "price": 54.99, "description": "Natural ingredients with real chicken as first ingredient"},
    {"name": "Cat Tree Tower", "category": "Pet Supplies", "price": 79.99, "description": "Multi-level cat condo with scratching posts"},
    
    # Office Supplies
    {"name": "Ergonomic Office Chair", "category": "Office Supplies", "price": 249.99, "description": "Adjustable lumbar support with breathable mesh back"},
    {"name": "Standing Desk Converter", "category": "Office Supplies", "price": 179.99, "description": "Sit-stand workstation for laptops and monitors"},
]

INTERACTION_TYPES = ["view", "click", "cart", "purchase", "favorite"]
INTERACTION_WEIGHTS = [0.5, 0.3, 0.1, 0.05, 0.05]  # Probability distribution


async def create_users(repo: UserRepository, count: int) -> list:
    """Create sample users"""
    users = []
    for i in range(count):
        user, created = await repo.get_or_create(
            external_id=f"user_{uuid4().hex[:8]}",
            defaults={
                "email": f"user{i}@example.com",
                "preferences": {
                    "categories": random.sample(CATEGORIES, k=random.randint(1, 3))
                }
            }
        )
        users.append(user)
        if (i + 1) % 100 == 0:
            logger.info(f"Created {i + 1} users")
    return users


async def create_products(repo: ProductRepository, count: int) -> list:
    """Create sample products"""
    products = []
    for i in range(count):
        template = random.choice(PRODUCT_TEMPLATES)
        
        # Add variation
        variation = random.randint(1, 100)
        name = f"{template['name']} {variation}"
        price = template['price'] * random.uniform(0.8, 1.2)
        
        product, created = await repo.get_or_create(
            external_id=f"prod_{uuid4().hex[:8]}",
            defaults={
                "name": name,
                "description": template.get('description', f"High quality {name.lower()}. Perfect for everyday use."),
                "category": template['category'],
                "subcategory": f"{template['category']}_sub",
                "brand": random.choice(BRANDS),
                "price": round(price, 2),
                "attributes": {
                    "color": random.choice(["Black", "White", "Blue", "Red", "Green"]),
                    "size": random.choice(["S", "M", "L", "XL"]),
                }
            }
        )
        products.append(product)
        if (i + 1) % 100 == 0:
            logger.info(f"Created {i + 1} products")
    return products


async def create_interactions(
    repo: InteractionRepository,
    users: list,
    products: list,
    count: int
) -> None:
    """Create sample interactions"""
    for i in range(count):
        user = random.choice(users)
        product = random.choice(products)
        interaction_type = random.choices(
            INTERACTION_TYPES,
            weights=INTERACTION_WEIGHTS
        )[0]
        
        # Random timestamp within last 30 days
        days_ago = random.randint(0, 30)
        
        await repo.log_interaction(
            user_id=user.id,
            product_id=product.id,
            interaction_type=interaction_type,
            extra_data={
                "source": random.choice(["home", "search", "category", "recommendation"]),
                "device": random.choice(["web", "mobile", "tablet"])
            }
        )
        
        if (i + 1) % 1000 == 0:
            logger.info(f"Created {i + 1} interactions")


async def generate_embeddings(products: list) -> None:
    """Generate embeddings for products"""
    logger.info("Generating product embeddings...")
    
    # Connect to Milvus
    await milvus_client.connect()
    
    batch_size = 50
    for i in range(0, len(products), batch_size):
        batch = products[i:i+batch_size]
        
        for product in batch:
            embedding = product_embedder.encode_product(
                name=product.name,
                description=product.description,
                category=product.category,
                brand=product.brand
            )
            
            await milvus_client.insert_product_embedding(
                product_id=str(product.external_id),
                embedding=embedding,
                category=product.category or ""
            )
        
        logger.info(f"Generated embeddings for {min(i + batch_size, len(products))} products")


async def seed_database(num_users: int, num_products: int, num_interactions: int):
    """Main seeding function"""
    setup_logging()
    
    logger.info("Initializing database...")
    await init_db()
    
    async with async_session_factory() as session:
        user_repo = UserRepository(session)
        product_repo = ProductRepository(session)
        interaction_repo = InteractionRepository(session)
        
        # Create users
        logger.info(f"Creating {num_users} users...")
        users = await create_users(user_repo, num_users)
        
        # Create products
        logger.info(f"Creating {num_products} products...")
        products = await create_products(product_repo, num_products)
        
        # Create interactions
        logger.info(f"Creating {num_interactions} interactions...")
        await create_interactions(interaction_repo, users, products, num_interactions)
        
        await session.commit()
        
        # Generate embeddings
        await generate_embeddings(products)
    
    logger.info("Seed complete!")


def main():
    parser = argparse.ArgumentParser(description="Seed the database with sample data")
    parser.add_argument("--users", type=int, default=100, help="Number of users to create")
    parser.add_argument("--products", type=int, default=500, help="Number of products to create")
    parser.add_argument("--interactions", type=int, default=5000, help="Number of interactions to create")
    args = parser.parse_args()
    
    asyncio.run(seed_database(args.users, args.products, args.interactions))
    
    print("\n" + "=" * 60)
    print("Database Seeded Successfully!")
    print("=" * 60)
    print(f"Users: {args.users}")
    print(f"Products: {args.products}")
    print(f"Interactions: {args.interactions}")
    print("=" * 60)


if __name__ == "__main__":
    main()
