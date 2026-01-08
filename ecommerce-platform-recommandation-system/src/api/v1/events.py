"""
Events API endpoints for ingesting user interactions
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status

from src.api.dependencies import get_event_svc, get_request_id
from src.services.event_service import EventService
from src.schemas.common import DataResponse, MetaInfo
from src.schemas.event import EventsRequest, EventsResponse
from src.core.logging import get_logger

logger = get_logger(__name__)

router = APIRouter(tags=["Events"])


@router.post(
    "/",
    response_model=DataResponse[EventsResponse],
    status_code=status.HTTP_202_ACCEPTED,
    summary="Ingest user interaction events",
    description="""
    Ingest a batch of user interaction events.
    
    Event types:
    - `view`: User viewed a product
    - `click`: User clicked on a product
    - `cart`: User added product to cart
    - `purchase`: User purchased a product
    - `favorite`: User favorited a product
    - `search`: User searched (product_id is search result)
    - `remove_cart`: User removed from cart
    - `unfavorite`: User unfavorited a product
    - `share`: User shared a product
    
    Events are processed asynchronously and used for:
    - Updating user preferences
    - Training recommendation models
    - Computing trending products
    
    Maximum 500 events per batch.
    """
)
async def ingest_events(
    request: EventsRequest,
    request_id: str = Depends(get_request_id),
    service: EventService = Depends(get_event_svc),
):
    """Ingest user interaction events"""
    start_time = datetime.utcnow()
    
    try:
        result = await service.process_events(request.events)
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        result.processing_time_ms = round(elapsed, 2)
        
        return DataResponse(
            success=True,
            data=result,
            meta=MetaInfo(
                request_id=request_id,
                latency_ms=round(elapsed, 2)
            )
        )
        
    except Exception as e:
        logger.error("Failed to process events", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": str(e)}
        )
