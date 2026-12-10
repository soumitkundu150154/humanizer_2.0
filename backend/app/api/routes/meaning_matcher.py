from fastapi import APIRouter, Depends, status

from app.schemas.humanizer import ErrorResponse
from app.schemas.meaning_matcher import MeaningMatchRequest, MeaningMatchResponse
from app.services.meaning_matcher_service import (
    MeaningMatcherService,
    get_meaning_matcher_service,
)

router = APIRouter(tags=["Meaning Matcher"])


@router.post(
    "/meaning-match",
    response_model=MeaningMatchResponse,
    status_code=status.HTTP_200_OK,
    summary="Compare semantic meaning and length of two paragraphs",
    description=(
        "Evaluates two separately pasted paragraphs to determine whether they convey "
        "the same core meaning in different or shorter wording, along with "
        "deterministic word/character deltas and factual preservation checks."
    ),
    responses={
        status.HTTP_422_UNPROCESSABLE_CONTENT: {
            "model": ErrorResponse,
            "description": "Invalid or empty paragraph inputs.",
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
async def compare_meaning(
    payload: MeaningMatchRequest,
    service: MeaningMatcherService = Depends(get_meaning_matcher_service),
) -> MeaningMatchResponse:
    """Compare two paragraphs for meaning equivalence, length change, and factual preservation."""
    return await service.compare(payload)
