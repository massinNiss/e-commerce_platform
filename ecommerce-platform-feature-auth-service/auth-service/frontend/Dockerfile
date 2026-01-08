# Stage 0, "build-stage", based on Node.js, to build and compile the frontend
FROM node:20-slim AS build-stage

WORKDIR /app

COPY package*.json ./
COPY uv.lock* ./

# Install dependencies (using npm ci for reproducible builds)
RUN npm ci

COPY . .

# Build-time environment variables
ARG VITE_API_URL=http://localhost:8000
ENV VITE_API_URL=${VITE_API_URL}

# Build the TypeScript application
RUN npm run build

# Stage 1, based on Nginx, to have only the compiled app, ready for production with Nginx
FROM nginx:1.27-alpine

# Copy built application
COPY --from=build-stage /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY ./nginx.conf /etc/nginx/conf.d/default.conf
COPY ./nginx-backend-not-found.conf /etc/nginx/extra-conf.d/backend-not-found.conf

# Create extra-conf.d directory if it doesn't exist
RUN mkdir -p /etc/nginx/extra-conf.d

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]