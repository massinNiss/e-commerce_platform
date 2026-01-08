# Docker Setup Guide

## Summary of Fixes

Your Dockerfiles had several critical issues that have been corrected:

### Backend Dockerfile Issues Fixed:
1. **Missing postgresql-client** - Added for health checks and database tools
2. **Missing alembic migrations** - Added `alembic upgrade head` to run migrations on startup
3. **Wrong health check endpoint** - Changed from `/health` to `/api/v1` (actual endpoint that exists)
4. **Wrong startup command** - Changed from `fastapi run` (experimental) to `uvicorn` (production-ready)
5. **Missing alembic files** - Added proper alembic directory and .ini file copying
6. **Incorrect database URL format** - Used correct PostgreSQL driver format

### Frontend Dockerfile Issues Fixed:
1. **Node.js version too new** - Changed from node:24 to node:20-slim for better stability
2. **Missing nginx extra-conf.d directory** - Added directory creation
3. **Missing trailing slash in dist path** - Corrected path without trailing slash
4. **Wrong nginx base image tag** - Changed from 1-alpine to 1.27-alpine (specific stable version)

### docker-compose.yml Issues Fixed:
1. **Wrong PostgreSQL port** - Changed port mapping from 5433:5433 to 5432:5432 (standard)
2. **Wrong DATABASE_URL format** - Fixed to use `postgresql+psycopg://` format with correct port
3. **Missing POSTGRES_* environment variables** - Added all required variables for backend config
4. **Missing network definition** - Added explicit bridge network for service communication
5. **Invalid DATABASE_URL syntax** - Had typo `aissam2020d@db:5433` (wrong port and password)
6. **Missing CORS environment variables** - Added proper CORS origins including Docker service names
7. **Wrong restart policy** - Changed from `always` to `unless-stopped` (better for development)
8. **Frontend VITE_API_URL not passed** - Added build args to pass API URL during build
9. **Health checks not optimal** - Improved all health checks with proper timeouts

## How to Run

### Build and Start All Services:
```bash
docker-compose up --build
```

### Access Your Application:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Database**: localhost:5432

### Useful Commands:

```bash
# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db

# Stop all services
docker-compose down

# Remove volumes (warning: deletes database)
docker-compose down -v

# Rebuild specific service
docker-compose build --no-cache backend

# Run a command in a container
docker-compose exec backend bash

# Connect to database
docker-compose exec db psql -U postgres -d authdb
```

## Environment Variables

The `docker-compose.yml` includes all necessary environment variables. For production:

1. Change `SECRET_KEY` to a strong random value
2. Change `FIRST_SUPERUSER_PASSWORD` to a secure password
3. Update `POSTGRES_PASSWORD` to a secure password
4. Update `SMTP_*` variables for email functionality
5. Set `ENVIRONMENT=production`
6. Update `BACKEND_CORS_ORIGINS` to your actual domain

## File Structure Explanation

```
backend/Dockerfile          - Python FastAPI backend (fixed)
frontend/Dockerfile         - Node.js + Nginx frontend (fixed)
docker-compose.yml          - Orchestration config (fixed)
.env.docker                 - Docker environment reference
```

## Troubleshooting

### Backend fails to start
- Check logs: `docker-compose logs backend`
- Ensure PostgreSQL is healthy: `docker-compose logs db`
- Verify DATABASE_URL format is correct

### Frontend shows blank page
- Check `VITE_API_URL` is correct in docker-compose.yml
- Ensure backend is accessible at that URL
- Check browser console for CORS errors

### Database connection fails
- Verify `POSTGRES_PASSWORD` matches in both db and backend sections
- Ensure port mapping is 5432:5432
- Check database container is healthy

### Port already in use
- Change port mappings in docker-compose.yml (e.g., 8001:8000 for backend)
- Or stop conflicting services: `docker-compose down`

## Next Steps

1. Review the updated Dockerfiles and docker-compose.yml
2. Run `docker-compose up --build`
3. Test the application at http://localhost:3000
4. Check all services are healthy: `docker-compose ps`
5. Monitor logs for any issues
