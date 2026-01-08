from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import payments
from .database import engine, Base

app = FastAPI(
    title="Payment Service",
    description="Microservice for handling payments, transactions, and refunds.",
    version="1.0.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(payments.router)

@app.on_event("startup")
async def startup():
    # Create tables on startup (for dev/demo purposes)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

@app.get("/")
async def root():
    return {"message": "Payment Service is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
