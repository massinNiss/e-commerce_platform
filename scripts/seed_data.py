"""
E-Commerce Platform Data Seeding Script
Creates 250 products and 10 users via the API
"""

import requests
import random
import time
from datetime import datetime, timedelta

BASE_URL = "http://localhost"
AUTH_API = f"{BASE_URL}/api/auth"
PRODUCT_API = f"{BASE_URL}/api/products"

# Admin credentials
ADMIN_EMAIL = "admin@localhost.com"
ADMIN_PASSWORD = "AdminPassword123!"

# Product data by category (50 products per category = 250 total)
PRODUCTS_DATA = {
    "Electronics": [
        "Wireless Bluetooth Headphones", "Smart Watch Pro", "Portable Power Bank 20000mAh",
        "USB-C Hub Adapter 7-in-1", "True Wireless Earbuds", "Mechanical Gaming Keyboard",
        "High Precision Gaming Mouse", "HD Webcam 1080p", "Portable SSD 1TB",
        "Smart Speaker Voice Assistant", "Bluetooth Speaker Portable", "Wireless Charging Pad",
        "Laptop Stand Adjustable", "Monitor LED 24 inch", "Tablet Stand Holder",
        "HDMI Cable 4K Ultra", "Wireless Mouse Ergonomic", "USB Flash Drive 128GB",
        "Noise Cancelling Headphones", "Smart Home Hub Controller", "Action Camera 4K",
        "Drone Mini Quadcopter", "VR Headset Gaming", "Portable Monitor 15 inch",
        "Smart Light Bulb RGB", "Smart Plug WiFi", "Fitness Tracker Band",
        "E-Reader Device", "Portable Bluetooth Printer", "Car Phone Mount Magnetic",
        "Dash Cam HD 1080p", "Wireless Keyboard Compact", "Gaming Headset 7.1",
        "Smart Doorbell Camera", "Robot Vacuum Cleaner", "Air Purifier HEPA",
        "Humidifier Ultrasonic", "Electric Toothbrush Smart", "Hair Dryer Ionic Pro",
        "Electric Shaver Rechargeable", "Massage Gun Deep Tissue", "Smart Scale Body Fat",
        "Blood Pressure Monitor", "Thermometer Digital", "Pulse Oximeter Fingertip",
        "LED Desk Lamp Touch", "Ring Light Selfie", "Microphone USB Condenser",
        "Webcam Stand Flexible", "Cable Management Box"
    ],
    "Clothing": [
        "Classic Cotton T-Shirt White", "Classic Cotton T-Shirt Black", "Slim Fit Jeans Blue",
        "Slim Fit Jeans Black", "Hoodie Sweatshirt Gray", "Hoodie Sweatshirt Navy",
        "Running Shoes Lightweight", "Running Shoes Pro Max", "Winter Jacket Waterproof",
        "Winter Jacket Down Filled", "Casual Sneakers Canvas", "Casual Sneakers Leather",
        "Dress Shirt Cotton White", "Dress Shirt Cotton Blue", "Sports Shorts Quick Dry",
        "Sports Shorts Compression", "Wool Sweater Crew Neck", "Wool Sweater V-Neck",
        "Leather Belt Brown", "Leather Belt Black", "Polo Shirt Classic",
        "Polo Shirt Sport", "Chino Pants Khaki", "Chino Pants Navy",
        "Denim Jacket Vintage", "Denim Jacket Modern", "Athletic Leggings Women",
        "Athletic Leggings Men", "Yoga Pants High Waist", "Cargo Pants Tactical",
        "Swimwear Trunks", "Swimwear Board Shorts", "Rain Jacket Packable",
        "Fleece Jacket Zip Up", "Baseball Cap Classic", "Beanie Winter Warm",
        "Scarf Cashmere", "Gloves Touchscreen", "Socks Athletic 6-Pack",
        "Underwear Boxer Briefs", "Sports Bra High Support", "Tank Top Workout",
        "Long Sleeve Thermal", "Cardigan Knit Open", "Blazer Casual Slim",
        "Shorts Cargo Utility", "Jogger Pants Tapered", "Windbreaker Jacket",
        "Puffer Vest Lightweight", "Oxford Shoes Leather"
    ],
    "Home & Garden": [
        "Robot Vacuum Smart", "Air Purifier Large Room", "Coffee Maker Programmable",
        "Blender High Speed Pro", "LED Desk Lamp Dimmable", "Ceramic Plant Pot Set",
        "Digital Kitchen Scale", "Fleece Throw Blanket", "Modern Wall Clock",
        "Food Storage Container Set", "Instant Pot Electric", "Air Fryer Digital",
        "Toaster Oven Compact", "Electric Kettle Stainless", "Hand Mixer Electric",
        "Cutting Board Bamboo Set", "Knife Set Chef Quality", "Cookware Set Nonstick",
        "Bakeware Set Complete", "Mixing Bowl Set Glass", "Measuring Cups Set",
        "Spice Rack Organizer", "Paper Towel Holder Stand", "Dish Drying Rack",
        "Trash Can Touchless", "Laundry Basket Collapsible", "Iron Steam Press",
        "Vacuum Cleaner Cordless", "Mop Steam Electric", "Shower Curtain Fabric",
        "Bath Towel Set Luxury", "Bed Sheet Set Cotton", "Pillow Memory Foam",
        "Mattress Topper Gel", "Duvet Cover Set Modern", "Curtains Blackout",
        "Rug Area Modern", "Doormat Welcome Entry", "Wall Art Canvas Print",
        "Photo Frame Set Multiple", "Mirror Wall Decorative", "Candle Set Scented",
        "Vase Ceramic Modern", "Indoor Plant Artificial", "Outdoor String Lights",
        "Garden Hose Expandable", "Pruning Shears Set", "Watering Can Metal",
        "Bird Feeder Hanging", "Solar Garden Lights"
    ],
    "Sports": [
        "Yoga Mat Non-Slip Premium", "Dumbbell Set Adjustable", "Resistance Bands Set 5pc",
        "Jump Rope Speed Training", "Foam Roller High Density", "Water Bottle Insulated",
        "Gym Bag Large Sport", "Basketball Official Size", "Tennis Racket Graphite",
        "Cycling Gloves Padded", "Running Belt Waist Pack", "Fitness Tracker Watch",
        "Workout Gloves Weight Lifting", "Pull Up Bar Doorway", "Push Up Bars Steel",
        "Ab Roller Wheel", "Kettlebell Cast Iron", "Medicine Ball Weighted",
        "Battle Rope Training", "Agility Ladder Speed", "Cones Training Set",
        "Soccer Ball Size 5", "Football American Official", "Volleyball Indoor",
        "Baseball Glove Leather", "Golf Balls Premium 12pk", "Swimming Goggles Anti-Fog",
        "Swim Cap Silicone", "Snorkel Set Complete", "Hiking Backpack 40L",
        "Camping Tent 2-Person", "Sleeping Bag Lightweight", "Sleeping Pad Inflatable",
        "Headlamp LED Rechargeable", "Compass Navigation Pro", "Water Filter Portable",
        "First Aid Kit Outdoor", "Sunglasses Sports Polarized", "Knee Brace Support",
        "Ankle Brace Compression", "Wrist Wraps Lifting", "Elbow Sleeve Support",
        "Back Brace Posture", "Ice Pack Gel Reusable", "Massage Ball Set",
        "Stretch Strap Yoga", "Balance Board Trainer", "Exercise Ball Stability",
        "TRX Suspension Trainer", "Punching Bag Heavy"
    ],
    "Food": [
        "Organic Coffee Beans 1kg", "Protein Powder Whey Vanilla", "Mixed Nuts Premium 500g",
        "Green Tea Collection 100ct", "Olive Oil Extra Virgin 1L", "Dark Chocolate 72% Set",
        "Raw Organic Honey 500g", "Energy Bars Protein 12pk", "Dried Fruit Mix 400g",
        "Multivitamin Daily 60ct", "Protein Shake Ready Drink", "Granola Organic Crunchy",
        "Almond Butter Natural", "Peanut Butter Creamy", "Coconut Oil Organic",
        "Chia Seeds Organic 500g", "Quinoa Organic 1kg", "Oatmeal Steel Cut",
        "Brown Rice Organic 2kg", "Pasta Whole Wheat", "Tomato Sauce Organic",
        "Chicken Broth Low Sodium", "Canned Tuna Wild Caught", "Salmon Smoked Premium",
        "Beef Jerky Original", "Turkey Jerky Peppered", "Trail Mix Energy",
        "Protein Cookies 12pk", "Rice Cakes Whole Grain", "Crackers Whole Wheat",
        "Hummus Classic 400g", "Salsa Fresh Medium", "Guacamole Ready Made",
        "Apple Cider Vinegar", "Balsamic Vinegar Aged", "Soy Sauce Low Sodium",
        "Sriracha Hot Sauce", "Maple Syrup Pure 500ml", "Agave Nectar Organic",
        "Stevia Sweetener Natural", "Sea Salt Himalayan", "Black Pepper Ground",
        "Cinnamon Powder Ceylon", "Turmeric Powder Organic", "Ginger Powder",
        "Vitamin D3 Supplement", "Omega 3 Fish Oil", "Probiotic Capsules",
        "Collagen Powder Peptides", "Creatine Monohydrate"
    ]
}

USERS = [
    {"email": "user1@example.com", "password": "User123!@#", "full_name": "John Smith"},
    {"email": "user2@example.com", "password": "User123!@#", "full_name": "Jane Doe"},
    {"email": "user3@example.com", "password": "User123!@#", "full_name": "Mike Johnson"},
    {"email": "user4@example.com", "password": "User123!@#", "full_name": "Sarah Williams"},
    {"email": "user5@example.com", "password": "User123!@#", "full_name": "David Brown"},
    {"email": "user6@example.com", "password": "User123!@#", "full_name": "Emily Davis"},
    {"email": "user7@example.com", "password": "User123!@#", "full_name": "Chris Miller"},
    {"email": "user8@example.com", "password": "User123!@#", "full_name": "Lisa Wilson"},
    {"email": "user9@example.com", "password": "User123!@#", "full_name": "Tom Anderson"},
    {"email": "user10@example.com", "password": "User123!@#", "full_name": "Amy Taylor"},
]

def get_admin_token():
    print("🔐 Logging in as admin...")
    response = requests.post(
        f"{AUTH_API}/login/access-token",
        data={"username": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        timeout=30
    )
    if response.status_code == 200:
        print("✅ Admin login successful!")
        return response.json()["access_token"]
    else:
        print(f"❌ Admin login failed: {response.text}")
        return None

def create_users():
    print("\n👥 Creating 10 users...")
    created = 0
    for user in USERS:
        try:
            response = requests.post(f"{AUTH_API}/users/signup", json=user, timeout=10)
            if response.status_code in [200, 201]:
                print(f"  ✅ Created: {user['email']}")
                created += 1
            elif "already exists" in response.text.lower():
                print(f"  ⚠️ Exists: {user['email']}")
                created += 1
            else:
                print(f"  ❌ Failed: {user['email']}")
        except Exception as e:
            print(f"  ❌ Error: {user['email']} - {e}")
    print(f"✅ Users ready: {created}/10")

def create_products(token):
    print("\n📦 Creating 250 products (50 per category)...")
    headers = {"Authorization": f"Bearer {token}"}
    created = 0
    product_id = 1
    
    for category, products in PRODUCTS_DATA.items():
        print(f"\n  📁 {category}:")
        for name in products:
            price = round(random.uniform(15.99, 299.99), 2)
            stock = random.randint(20, 200)
            
            product = {
                "name": name,
                "description": f"High quality {name.lower()}. Premium materials, fast shipping.",
                "price": price,
                "category": category,
                "stock": stock,
                "images": [f"https://picsum.photos/seed/{product_id}/400/400"]
            }
            
            try:
                response = requests.post(PRODUCT_API, json=product, headers=headers, timeout=10)
                if response.status_code in [200, 201]:
                    created += 1
                else:
                    print(f"    ❌ {name[:30]}: {response.text[:50]}")
            except Exception as e:
                print(f"    ❌ {name[:30]}: {e}")
            
            product_id += 1
        
        print(f"    ✅ {len(products)} products created")
        time.sleep(0.3)  # Small delay between categories
    
    print(f"\n✅ Total products created: {created}/250")

def main():
    print("=" * 50)
    print("🚀 E-Commerce Data Seeding (250 products)")
    print("=" * 50)
    
    create_users()
    
    token = get_admin_token()
    if not token:
        print("❌ Cannot continue without admin token")
        return
    
    create_products(token)
    
    print("\n" + "=" * 50)
    print("✅ Seeding complete!")
    print("=" * 50)
    print("\n📋 Summary:")
    print("   - 10 users (password: User123!@#)")
    print("   - 250 products across 5 categories")
    print("   - Admin: admin@localhost.com / AdminPassword123!")
    print("\n🌐 Access: http://localhost")

if __name__ == "__main__":
    main()
