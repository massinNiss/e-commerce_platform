FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy all application code first
COPY . /app/

# Install Python dependencies directly instead of using -e
RUN pip install --default-timeout=100 --no-cache-dir fastapi sqlmodel alembic psycopg[binary] python-multipart pydantic-settings pydantic email-validator tenacity uvicorn[standard] starlette

# Create non-root user
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=15s \
    CMD curl -f http://localhost:8000/api/v1/utils/health-check/ || exit 1

EXPOSE 8000

CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
