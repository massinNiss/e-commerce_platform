"""
Standalone Testing Guide for Recommendation System

This guide shows how to test the recommendation service without other microservices.
"""

import asyncio
import sys
from pathlib import Path
from uuid import uuid4

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))


async def test_recommendations():
    """Test the full recommendation flow with mock data"""
    from src.core.logging import setup_logging
    from src.models.database import async_session_factory, init_db
    from src.services.recommendation_service import RecommendationService
    from src.services.trending_service import TrendingService
    from src.services.event_service import EventService
    from src.schemas.event import UserEvent
    
    setup_logging()
    print("\n" + "=" * 60)
    print("RECOMMENDATION SYSTEM - STANDALONE TEST")
    print("=" * 60)
    
    # Initialize database
    print("\n[1] Initializing database...")
    await init_db()
    
    async with async_session_factory() as session:
        # Initialize services
        rec_service = RecommendationService(session)
        trending_service = TrendingService(session)
        event_service = EventService(session)
        
        # Test 1: Get recommendations for a user
        print("\n[2] Testing user recommendations...")
        test_user_id = "test_user_001"
        
        try:
            recommendations = await rec_service.get_user_recommendations(
                user_id=test_user_id,
                limit=5,
                context="home"
            )
            print(f"    ✓ Got {len(recommendations.recommendations)} recommendations for {test_user_id}")
            for rec in recommendations.recommendations[:3]:
                print(f"      - {rec.product_id}: score={rec.score:.3f}, reason='{rec.reason}'")
        except Exception as e:
            print(f"    ✗ Failed: {e}")
        
        # Test 2: Get trending products
        print("\n[3] Testing trending products...")
        try:
            trending = await trending_service.get_trending(
                category=None,
                period="24h",
                limit=5
            )
            print(f"    ✓ Got {len(trending)} trending products")
            for t in trending[:3]:
                print(f"      - {t['product_id']}: trend_score={t['trend_score']:.3f}")
        except Exception as e:
            print(f"    ✗ Failed: {e}")
        
        # Test 3: Ingest events
        print("\n[4] Testing event ingestion...")
        try:
            events = [
                UserEvent(
                    user_id="test_user_002",
                    product_id="test_product_001",
                    event_type="view"
                ),
                UserEvent(
                    user_id="test_user_002",
                    product_id="test_product_001",
                    event_type="cart"
                )
            ]
            result = await event_service.process_events(events)
            await session.commit()
            print(f"    ✓ Processed {result.events_accepted} events")
        except Exception as e:
            print(f"    ✗ Failed: {e}")
        
        # Test 4: Similar products
        print("\n[5] Testing similar products...")
        try:
            from src.repositories.product_repository import ProductRepository
            product_repo = ProductRepository(session)
            products = await product_repo.get_active_products(limit=1)
            
            if products:
                product_id = str(products[0].external_id)
                similar = await rec_service.get_similar_products(
                    product_id=product_id,
                    limit=5
                )
                print(f"    ✓ Got {len(similar.similar_products)} similar products for {product_id}")
            else:
                print("    ⚠ No products found in database. Run seed_data.py first.")
        except Exception as e:
            print(f"    ✗ Failed: {e}")
    
    print("\n" + "=" * 60)
    print("STANDALONE TEST COMPLETE")
    print("=" * 60)
    print("\nNext steps:")
    print("1. Start the API server: python -m uvicorn main:app --reload")
    print("2. Open API docs: http://localhost:8000/docs")
    print("3. Test endpoints with Swagger UI")


def main():
    print("Starting standalone test...")
    asyncio.run(test_recommendations())


if __name__ == "__main__":
    main()
