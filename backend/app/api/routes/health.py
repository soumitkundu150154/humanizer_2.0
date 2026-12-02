from fastapi import APIRouter, status

from app.core.config import get_settings
from app.schemas.health import HealthResponse
from app.schemas.humanizer import ErrorResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="Health check",
    description="Returns service availability status and application identity.",
    responses={
        status.HTTP_500_INTERNAL_SERVER_ERROR: {
            "model": ErrorResponse,
            "description": "Unexpected internal server error.",
        }
    },
)
async def health_check() -> HealthResponse:
    """Return service health status and application name."""
    settings = get_settings()
    return HealthResponse(
        status="healthy",
        application=settings.APP_NAME,
    )
