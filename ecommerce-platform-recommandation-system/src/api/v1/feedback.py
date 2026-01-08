"""
Feedback API endpoints
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status

from src.api.dependencies import get_recommendation_svc, get_request_id
from src.services.recommendation_service import RecommendationService
from src.schemas.common import DataResponse, MetaInfo
from src.schemas.feedback import FeedbackRequest, FeedbackResponse
from src.core.exceptions import ProductNotFoundError
from src.core.logging import get_logger

logger = get_logger(__name__)

router = APIRouter(tags=["Feedback"])


@router.post(
    "",
    response_model=DataResponse[FeedbackResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Submit recommendation feedback",
    description="""
    Submit user feedback on a recommendation.
    
    Feedback types:
    - `clicked`: User clicked on the recommendation
    - `dismissed`: User dismissed the recommendation
    - `purchased`: User purchased the recommended product
    - `rated`: User rated the recommendation
    - `shared`: User shared the recommendation
    - `saved`: User saved the product
    
    This feedback is used to improve future recommendations and model training.
    """
)
async def submit_feedback(
    request: FeedbackRequest,
    request_id: str = Depends(get_request_id),
    service: RecommendationService = Depends(get_recommendation_svc),
):
    """Submit feedback on a recommendation"""
    start_time = datetime.utcnow()
    
    try:
        context = None
        if request.context:
            context = request.context.model_dump()
        
        feedback_id = await service.log_feedback(
            user_id=request.user_id,
            product_id=request.product_id,
            feedback_type=request.feedback_type,
            recommendation_id=request.recommendation_id,
            rating=request.rating,
            context=context
        )
        
        elapsed = (datetime.utcnow() - start_time).total_seconds() * 1000
        
        response = FeedbackResponse(
            feedback_id=feedback_id,
            recorded_at=datetime.utcnow()
        )
        
        return DataResponse(
            success=True,
            data=response,
            meta=MetaInfo(
                request_id=request_id,
                latency_ms=round(elapsed, 2)
            )
        )
        
    except ProductNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": e.code, "message": e.message}
        )
    except Exception as e:
        logger.error("Failed to log feedback", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": str(e)}
        )
