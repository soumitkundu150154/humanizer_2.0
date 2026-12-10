from fastapi import APIRouter, Depends, status

from app.schemas.humanizer import ErrorResponse
from app.schemas.shorten import ShortenRequest, ShortenResponse
from app.services.humanizer_service import HumanizerService, get_humanizer_service

router = APIRouter(tags=["Shortener"])


@router.post(
    "/shorten",
    response_model=ShortenResponse,
    response_model_exclude_none=True,
    status_code=status.HTTP_200_OK,
    summary="Shorten text with AI and optionally compare meaning",
    description=(
        "Condenses input text according to the chosen shorten level and style, "
        "validates factual preservation, and optionally runs Meaning Matcher to "
        "verify whether the shortened version keeps the original meaning."
    ),
    responses={
        status.HTTP_422_UNPROCESSABLE_CONTENT: {
            "model": ErrorResponse,
            "description": "Invalid input text or shorten parameters.",
        },
        status.HTTP_429_TOO_MANY_REQUESTS: {
            "model": ErrorResponse,
            "description": "Rate limit exceeded.",
        },
        status.HTTP_502_BAD_GATEWAY: {
            "model": ErrorResponse,
            "description": "AI provider returned an invalid structured response.",
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ErrorResponse,
            "description": "AI engine is not configured or temporarily unavailable.",
        },
        status.HTTP_504_GATEWAY_TIMEOUT: {
            "model": ErrorResponse,
            "description": "AI provider request timed out.",
        },
    },
)
async def shorten_text(
    payload: ShortenRequest,
    service: HumanizerService = Depends(get_humanizer_service),
) -> ShortenResponse:
    """Shorten text via Groq and optionally run Meaning Matcher comparison."""
    return await service.shorten(payload)
