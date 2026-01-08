import asyncio
import asyncpg
from datetime import datetime

DATABASE_URL = "postgresql://postgres:aissam2020@localhost:5432/authdb"

async def list_users():
    try:
        conn = await asyncpg.connect(DATABASE_URL)
        rows = await conn.fetch('SELECT id, email, full_name, is_superuser, is_active FROM "user"')
        print(f"\n{'ID':<5} | {'Email':<30} | {'Name':<20} | {'Superuser':<10} | {'Active':<10}")
        print("-" * 90)
        for row in rows:
            email = row['email'] or ""
            name = row['full_name'] or ""
            print(f"{str(row['id']):<5} | {email:<30} | {name:<20} | {str(row['is_superuser']):<10} | {str(row['is_active']):<10}")
        await conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(list_users())
