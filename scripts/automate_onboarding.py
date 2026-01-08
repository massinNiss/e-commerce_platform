import re
import json
import time
import urllib.request
import urllib.error
import sys

# Configuration
API_BASE_URL = "http://localhost/api"
PRODUCT_API_URL = f"{API_BASE_URL}/products"
ADMIN_EMBEDDING_URL = f"{API_BASE_URL}/recommendations/admin/generate-embeddings"
ADMIN_TRAIN_URL = f"{API_BASE_URL}/recommendations/admin/train-ncf-model"
ADMIN_STATUS_URL = f"{API_BASE_URL}/recommendations/admin/ml-status"

def parse_products_from_sql(sql_file_path):
    print(f"Reading products from {sql_file_path}...")
    with open(sql_file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Regex to extract values from INSERT statements
    # INSERT INTO products (name, description, price, stock, category, images) VALUES
    # ('Name', 'Desc', 10.99, 100, 'Category', '["url"]')
    pattern = r"\('([^']*)', '([^']*)', ([0-9\.]+), ([0-9]+), '([^']*)', '([^']*)'\)"
    matches = re.findall(pattern, content)
    
    products = []
    for match in matches:
        # format: name, description, price, stock, category, images_str
        # Clean images string which might be escaped
        images_str = match[5].replace('\\"', '"')
        try:
            images = json.loads(images_str)
        except:
            images = [images_str]
            
        products.append({
            "name": match[0],
            "description": match[1],
            "price": float(match[2]),
            "stock": int(match[3]),
            "category": match[4],
            "images": images
        })
    
    print(f"Parsed {len(products)} products from SQL file.")
    return products

def create_product(product):
    data = json.dumps(product).encode('utf-8')
    req = urllib.request.Request(PRODUCT_API_URL, data=data, headers={'Content-Type': 'application/json'})
    
    try:
        with urllib.request.urlopen(req) as response:
            if response.getcode() == 201:
                # print(f"Created: {product['name']}")
                return True
            else:
                print(f"Failed to create {product['name']}: Status {response.getcode()}")
                return False
    except urllib.error.URLError as e:
        print(f"Error creating {product['name']}: {e}")
        return False

def trigger_admin_task(url, task_name):
    print(f"\n--- Triggering {task_name} ---")
    print(f"POST {url}")
    req = urllib.request.Request(url, method="POST")
    
    try:
        with urllib.request.urlopen(req, timeout=300) as response:
            result = json.loads(response.read().decode('utf-8'))
            print(f"Success: {json.dumps(result, indent=2)}")
            return True
    except urllib.error.HTTPError as e:
        print(f"HTTP Error: {e.code} - {e.read().decode('utf-8')}")
        return False
    except Exception as e:
        print(f"Error: {e}")
        return False

def check_status():
    print(f"\n--- Checking ML Status ---")
    try:
        with urllib.request.urlopen(ADMIN_STATUS_URL) as response:
            result = json.loads(response.read().decode('utf-8'))
            print(f"Status: {json.dumps(result, indent=2)}")
    except Exception as e:
        print(f"Error checking status: {e}")

def main():
    # 1. Parse products
    products = parse_products_from_sql("scripts/seed_products.sql")
    if not products:
        print("No products found to seed.")
        return

    # 2. Create products
    print(f"\n--- Seeding {len(products)} Products ---")
    success_count = 0
    for i, product in enumerate(products):
        if create_product(product):
            success_count += 1
        if (i + 1) % 10 == 0:
            print(f"Processed {i + 1}/{len(products)} products...")
            
    print(f"Seeding completed. Created {success_count}/{len(products)} products.")
    
    if success_count == 0:
        print("No products created. Aborting ML steps.")
        return

    # 3. Trigger Product Synchronization (Fetch from Product Service)
    ADMIN_SYNC_URL = f"{API_BASE_URL}/recommendations/admin/sync-products"
    trigger_admin_task(ADMIN_SYNC_URL, "Product Synchronization")
    
    # 4. Generate Embeddings
    trigger_admin_task(ADMIN_EMBEDDING_URL, "Embedding Generation")
    
    # 5. Train NCF Model
    # Note: Requires interactions, might fail if clean DB, but we try anyway
    trigger_admin_task(ADMIN_TRAIN_URL, "NCF Model Training")
    
    # 6. Check Final Status
    check_status()

if __name__ == "__main__":
    main()
