#!/usr/bin/env python3
"""
Admin Account Creation Script for ShopElite E-Commerce Platform

This script creates admin accounts in the auth service database.
Run this script from the command line to create new admin users.

Usage:
    python create_admin.py

Requirements:
    - PostgreSQL database must be running
    - Run from the auth-service directory
"""

import asyncio
import sys
import getpass
import re
import uuid
from datetime import datetime, timezone

# Check if we're running inside Docker or locally
try:
    import asyncpg
except ImportError:
    print("Error: asyncpg not installed. Run: pip install asyncpg")
    sys.exit(1)

try:
    from passlib.context import CryptContext
except ImportError:
    print("Error: passlib not installed. Run: pip install passlib[bcrypt]")
    sys.exit(1)

# Use the same password context as the auth service
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

DATABASE_URL = "postgresql://postgres:aissam2020@localhost:5432/authdb"
# For Docker: "postgresql://postgres:aissam2020@auth-db:5432/authdb"


def validate_email(email: str) -> bool:
    """Validate email format."""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def hash_password(password: str) -> str:
    """Hash password using passlib (same as auth service)."""
    return pwd_context.hash(password)


async def create_admin_user(email: str, password: str, full_name: str):
    """Create an admin user in the database."""
    
    try:
        # Connect to database
        conn = await asyncpg.connect(DATABASE_URL)
        
        # Check if user already exists
        existing = await conn.fetchrow(
            "SELECT id FROM \"user\" WHERE email = $1",
            email
        )
        
        if existing:
            print(f"\n❌ Error: User with email '{email}' already exists!")
            await conn.close()
            return False
        
        # Hash the password
        hashed_password = hash_password(password)
        
        # Insert admin user
        await conn.execute(
            """
            INSERT INTO "user" (id, email, hashed_password, full_name, is_superuser, is_active, created_at)
            VALUES ($1, $2, $3, $4, TRUE, TRUE, $5)
            """,
            uuid.uuid4(),
            email,
            hashed_password,
            full_name,
            datetime.utcnow()
        )
        
        print(f"\n✅ Admin user created successfully!")
        print(f"   Email: {email}")
        print(f"   Name: {full_name}")
        print(f"   Role: Superuser/Admin")
        
        await conn.close()
        return True
        
    except asyncpg.PostgresError as e:
        print(f"\n❌ Database error: {e}")
        return False
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        return False


import argparse

def main():
    """Main function to run the admin creation wizard."""
    
    parser = argparse.ArgumentParser(description='Create admin user')
    parser.add_argument('--email', help='Admin email')
    parser.add_argument('--password', help='Admin password')
    parser.add_argument('--name', help='Admin full name')
    parser.add_argument('--yes', '-y', action='store_true', help='Skip confirmation')
    
    args = parser.parse_args()
    
    # Non-interactive mode
    if args.email and args.password:
        email = args.email
        password = args.password
        full_name = args.name or "Administrator"
        
        if not validate_email(email):
            print("❌ Invalid email format.")
            return

        print(f"\n📋 Creating admin account:")
        print(f"   Email: {email}")
        print(f"   Name: {full_name}")
        
        asyncio.run(create_admin_user(email, password, full_name))
        return

    # Interactive mode
    print("\n" + "="*50)
    print("   🔐 ShopElite Admin Account Creator")
    print("="*50 + "\n")
    
    # Get email
    while True:
        email = input("Enter admin email: ").strip()
        if validate_email(email):
            break
        print("❌ Invalid email format. Please try again.\n")
    
    # Get full name
    full_name = input("Enter full name: ").strip()
    if not full_name:
        full_name = "Administrator"
    
    # Get password
    while True:
        password = getpass.getpass("Enter password (min 8 chars): ")
        if len(password) < 8:
            print("❌ Password must be at least 8 characters.\n")
            continue
        
        confirm = getpass.getpass("Confirm password: ")
        if password != confirm:
            print("❌ Passwords do not match. Please try again.\n")
            continue
        break
    
    # Confirm
    print(f"\n📋 Creating admin account:")
    print(f"   Email: {email}")
    print(f"   Name: {full_name}")
    
    confirm = input("\nProceed? (y/n): ").strip().lower()
    if confirm != 'y':
        print("\n❌ Cancelled.")
        return
    
    # Create the admin user
    asyncio.run(create_admin_user(email, password, full_name))
    
    print("\n" + "-"*50)
    print("💡 You can now login at: http://localhost/admin/login")
    print("-"*50 + "\n")


if __name__ == "__main__":
    main()
