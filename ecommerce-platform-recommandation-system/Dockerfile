# =============================================================================
# Recommendation System Microservice - Dockerfile
# =============================================================================

FROM python:3.11-slim as base

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONFAULTHANDLER=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# =============================================================================
# Builder stage - install Python dependencies
# =============================================================================

FROM base as builder

COPY requirements.txt .

RUN pip install --user --no-cache-dir --timeout 300 --retries 5 -r requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu

# =============================================================================

FROM base AS production

# Create non-root user first
RUN useradd -m -u 1000 appuser

# Copy Python packages from builder to appuser's local
COPY --from=builder /root/.local /home/appuser/.local
ENV PATH=/home/appuser/.local/bin:$PATH

# Copy application code
COPY --chown=appuser:appuser . .

# Create directories
RUN mkdir -p /app/models /app/logs && \
    chown -R appuser:appuser /app /home/appuser/.local

USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Default command
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]

# =============================================================================
# Worker stage
# =============================================================================

FROM production as worker

CMD ["celery", "-A", "src.workers.celery_app", "worker", "--loglevel=info"]

# =============================================================================
# Beat stage (scheduler)
# =============================================================================

FROM production as beat

CMD ["celery", "-A", "src.workers.celery_app", "beat", "--loglevel=info"]
