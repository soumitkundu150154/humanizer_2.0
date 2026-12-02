from fastapi import APIRouter, Query, Request, status

from app.core.config import get_settings
from app.schemas.health import ApiStatusResponse, HealthResponse
from app.schemas.humanizer import ErrorResponse
from app.services.groq_service import GroqService, get_groq_service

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


@router.get(
    "/health/api-status",
    response_model=ApiStatusResponse,
    status_code=status.HTTP_200_OK,
    summary="Check and optionally refresh AI API connection status",
    description=(
        "Verifies whether GROQ_API_KEY is configured and able to connect to Groq. "
        "Pass refresh=true to clear cached settings and reload backend/.env."
    ),
    responses={
        status.HTTP_500_INTERNAL_SERVER_ERROR: {
            "model": ErrorResponse,
            "description": "Unexpected internal server error.",
        }
    },
)
async def api_connection_status(
    request: Request,
    refresh: bool = Query(
        default=False,
        description="Reload cached settings and Groq client from environment/.env before checking.",
    ),
) -> ApiStatusResponse:
    """Verify Groq API key and connectivity, optionally refreshing cached configuration."""
    settings_override = request.app.dependency_overrides.get(get_settings)
    groq_override = request.app.dependency_overrides.get(get_groq_service)

    if refresh and settings_override is None and groq_override is None:
        get_settings.cache_clear()
        get_groq_service.cache_clear()

    settings = settings_override() if settings_override else get_settings()
    groq_service: GroqService = (
        groq_override() if groq_override else get_groq_service()
    )

    result = await groq_service.check_connection()
    return ApiStatusResponse(
        backend_status="healthy",
        application=settings.APP_NAME,
        **result,
    )
