"""
Tests for recommendation API endpoints
"""

import pytest
from httpx import AsyncClient
from fastapi import status


class TestHealthEndpoints:
    """Test health check endpoints"""
    
    @pytest.mark.asyncio
    async def test_health_check(self, test_client: AsyncClient):
        """Test /health endpoint"""
        response = await test_client.get("/health")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["status"] == "healthy"
        assert "version" in data


class TestRecommendationEndpoints:
    """Test recommendation endpoints"""
    
    @pytest.mark.asyncio
    async def test_get_user_recommendations(self, test_client: AsyncClient):
        """Test GET /api/v1/recommendations/user/{userId}"""
        response = await test_client.get("/api/v1/recommendations/user/test_user_123")
        # Will return 200 with empty recommendations for new user
        assert response.status_code in [status.HTTP_200_OK, status.HTTP_404_NOT_FOUND]
    
    @pytest.mark.asyncio
    async def test_get_similar_products(self, test_client: AsyncClient):
        """Test GET /api/v1/recommendations/product/{productId}"""
        response = await test_client.get("/api/v1/recommendations/product/test_product_123")
        # Will return 404 for non-existent product
        assert response.status_code in [status.HTTP_200_OK, status.HTTP_404_NOT_FOUND]


class TestTrendingEndpoints:
    """Test trending endpoints"""
    
    @pytest.mark.asyncio
    async def test_get_trending(self, test_client: AsyncClient):
        """Test GET /api/v1/trending"""
        response = await test_client.get("/api/v1/trending")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["success"] == True
        assert "data" in data


class TestEventEndpoints:
    """Test event ingestion endpoints"""
    
    @pytest.mark.asyncio
    async def test_post_events(self, test_client: AsyncClient):
        """Test POST /api/v1/events"""
        events_payload = {
            "events": [
                {
                    "user_id": "test_user",
                    "product_id": "test_product",
                    "event_type": "view",
                    "timestamp": "2024-01-15T10:00:00Z"
                }
            ]
        }
        response = await test_client.post("/api/v1/events", json=events_payload)
        assert response.status_code == status.HTTP_202_ACCEPTED


class TestFeedbackEndpoints:
    """Test feedback endpoints"""
    
    @pytest.mark.asyncio
    async def test_post_feedback(self, test_client: AsyncClient):
        """Test POST /api/v1/feedback"""
        feedback_payload = {
            "user_id": "test_user",
            "product_id": "test_product",
            "feedback_type": "clicked"
        }
        response = await test_client.post("/api/v1/feedback", json=feedback_payload)
        # May return 404 if product doesn't exist, but should not error
        assert response.status_code in [status.HTTP_201_CREATED, status.HTTP_404_NOT_FOUND]
