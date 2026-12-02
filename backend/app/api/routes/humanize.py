from fastapi import APIRouter, Depends, status

from app.schemas.humanizer import ErrorResponse, HumanizeRequest, HumanizeResponse
from app.services.humanizer_service import HumanizerService, get_humanizer_service

router = APIRouter(tags=["Humanizer"])


@router.post(
    "/humanize",
    response_model=HumanizeResponse,
    response_model_exclude_none=True,
    status_code=status.HTTP_200_OK,
    summary="Humanize and refine text",
    description=(
        "Validates an input text payload, selects an adaptive editing strategy, "
        "and rewrites the text via Groq while validating factual/citation "
        "preservation. Optionally runs pre-rewrite writing analysis, post-rewrite "
        "quality evaluation, and up to 2 distinct alternative rewrites."
    ),
    responses={
        status.HTTP_400_BAD_REQUEST: {
            "model": ErrorResponse,
            "description": "Malformed or semantically invalid request.",
        },
        status.HTTP_422_UNPROCESSABLE_CONTENT: {
            "model": ErrorResponse,
            "description": "Request payload failed schema or input validation.",
        },
        status.HTTP_429_TOO_MANY_REQUESTS: {
            "model": ErrorResponse,
            "description": "Rate limit exceeded.",
        },
        status.HTTP_500_INTERNAL_SERVER_ERROR: {
            "model": ErrorResponse,
            "description": "Unexpected internal server error.",
        },
        status.HTTP_502_BAD_GATEWAY: {
            "model": ErrorResponse,
            "description": "AI provider returned an empty or invalid structured response.",
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ErrorResponse,
            "description": "AI humanization engine is not configured or temporarily unavailable.",
        },
        status.HTTP_504_GATEWAY_TIMEOUT: {
            "model": ErrorResponse,
            "description": "AI provider request timed out.",
        },
    },
)
async def humanize_text(
    payload: HumanizeRequest,
    service: HumanizerService = Depends(get_humanizer_service),
) -> HumanizeResponse:
    """Validate request and delegate text humanization to the service layer."""
    return await service.humanize(payload)
