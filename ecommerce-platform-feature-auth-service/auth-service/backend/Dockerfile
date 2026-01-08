FROM python:3.10-slim

ENV PYTHONUNBUFFERED=1

WORKDIR /app/

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency files
COPY pyproject.toml ./
COPY uv.lock* ./

# Install dependencies - use pip with requirements instead of editable install
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir \
    fastapi[standard]>=0.114.2 \
    python-multipart>=0.0.7 \
    email-validator>=2.1.0.post1 \
    "passlib[bcrypt]>=1.7.4" \
    tenacity>=8.2.3 \
    pydantic>2.0 \
    emails>=0.6 \
    jinja2>=3.1.4 \
    alembic>=1.12.1 \
    httpx>=0.25.1 \
    "psycopg[binary]>=3.1.13" \
    sqlmodel>=0.0.21 \
    bcrypt==4.3.0 \
    pydantic-settings>=2.2.1 \
    "sentry-sdk[fastapi]>=1.40.6" \
    pyjwt>=2.8.0 \
    uvicorn[standard]>=0.24.0

# Copy application code
COPY ./app /app/app
COPY ./alembic.ini /app/alembic.ini

# Create non-root user for security
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/utils/health-check/ || exit 1

# Run migrations, initialize data, and start server
CMD ["sh", "-c", "alembic upgrade head && python -m app.backend_pre_start && uvicorn app.main:app --host 0.0.0.0 --port 8000"]