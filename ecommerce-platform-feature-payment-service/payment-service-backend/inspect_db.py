import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def inspect_db():
    engine = create_async_engine("sqlite+aiosqlite:///./payment.db")
    async with engine.connect() as conn:
        result = await conn.execute(text("SELECT * FROM payments"))
        rows = result.fetchall()
        print("--- PAYMENTS ---")
        for row in rows:
            print(row)

if __name__ == "__main__":
    asyncio.run(inspect_db())
