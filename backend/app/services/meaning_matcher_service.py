from typing import Any

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import AIServiceNotConfiguredError
from app.prompts.meaning_matcher import build_meaning_match_messages
from app.schemas.meaning_matcher import (
    MeaningMatchRequest,
    MeaningMatchResponse,
    MeaningMatchVerdict,
    StructuredMeaningMatchOutput,
)
from app.services.groq_service import (
    GroqService,
    get_groq_service,
    parse_structured_output,
)
from app.services.preservation_service import PreservationValidator

MEANING_MATCH_OUTPUT_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "is_same_meaning": {"type": "boolean"},
        "meaning_similarity_score": {"type": "integer"},
        "verdict_summary": {"type": "string"},
        "shared_core_points": {"type": "array", "items": {"type": "string"}},
        "key_differences": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "is_same_meaning",
        "meaning_similarity_score",
        "verdict_summary",
        "shared_core_points",
        "key_differences",
    ],
    "additionalProperties": False,
}


def _classify_verdict(
    *,
    is_same_meaning: bool,
    similarity_score: int,
    word_count_a: int,
    word_count_b: int,
    char_count_a: int,
    char_count_b: int,
) -> tuple[MeaningMatchVerdict, str, bool]:
    is_shorter = word_count_b < word_count_a or (
        word_count_b == word_count_a and char_count_b < char_count_a
    )
    is_longer = word_count_b > word_count_a or (
        word_count_b == word_count_a and char_count_b > char_count_a
    )

    if is_same_meaning:
        if is_shorter:
            return (
                MeaningMatchVerdict.SAME_MEANING_SHORTER,
                "Same meaning — shorter & reworded",
                True,
            )
        if is_longer:
            return (
                MeaningMatchVerdict.SAME_MEANING_LONGER,
                "Same meaning — expanded",
                False,
            )
        return (
            MeaningMatchVerdict.SAME_MEANING_SIMILAR_LENGTH,
            "Same meaning — different wording",
            False,
        )

    if similarity_score >= 45:
        return (
            MeaningMatchVerdict.PARTIALLY_SIMILAR,
            "Partially similar — some meaning differences",
            is_shorter,
        )

    return (
        MeaningMatchVerdict.DIFFERENT_MEANING,
        "Different meaning",
        is_shorter,
    )


class MeaningMatcherService:
    """Compares two paragraphs for semantic equivalence, length delta, and factual preservation."""

    def __init__(
        self,
        settings: Settings | None = None,
        groq_service: GroqService | None = None,
        preservation_validator: PreservationValidator | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.groq_service = groq_service or GroqService(settings=self.settings)
        self.preservation_validator = preservation_validator or PreservationValidator()

    async def compare(self, request: MeaningMatchRequest) -> MeaningMatchResponse:
        """Compare Paragraph A and Paragraph B for meaning, shortening, and differences."""
        word_count_a = len(request.text_a.split())
        word_count_b = len(request.text_b.split())
        char_count_a = len(request.text_a)
        char_count_b = len(request.text_b)
        word_delta = word_count_b - word_count_a
        length_change_percent = (
            round(((char_count_b - char_count_a) / char_count_a) * 100, 1)
            if char_count_a > 0
            else 0.0
        )

        preservation_report = self.preservation_validator.validate(
            request.text_a,
            request.text_b,
            preserve_citations=request.preserve_citations,
        )

        if request.text_a == request.text_b:
            return MeaningMatchResponse(
                success=True,
                text_a=request.text_a,
                text_b=request.text_b,
                verdict=MeaningMatchVerdict.SAME_MEANING_SIMILAR_LENGTH,
                verdict_label="Identical text (same meaning)",
                is_same_meaning=True,
                is_shorter=False,
                meaning_similarity_score=100,
                word_count_a=word_count_a,
                word_count_b=word_count_b,
                word_delta=0,
                char_count_a=char_count_a,
                char_count_b=char_count_b,
                length_change_percent=0.0,
                verdict_summary="Both paragraphs are identical word-for-word.",
                shared_core_points=["Complete textual and semantic match."],
                key_differences=[],
                preservation_report=preservation_report,
            )

        if not self.settings.is_groq_configured:
            raise AIServiceNotConfiguredError()

        messages = build_meaning_match_messages(request.text_a, request.text_b)
        completion = await self.groq_service.generate_structured_completion(
            messages=messages,
            json_schema=MEANING_MATCH_OUTPUT_JSON_SCHEMA,
            schema_name="meaning_match_response",
            temperature=0.15,
        )
        parsed = parse_structured_output(
            completion.content, StructuredMeaningMatchOutput, stage="meaning_match"
        )

        verdict, verdict_label, is_shorter = _classify_verdict(
            is_same_meaning=parsed.is_same_meaning,
            similarity_score=parsed.meaning_similarity_score,
            word_count_a=word_count_a,
            word_count_b=word_count_b,
            char_count_a=char_count_a,
            char_count_b=char_count_b,
        )

        return MeaningMatchResponse(
            success=True,
            text_a=request.text_a,
            text_b=request.text_b,
            verdict=verdict,
            verdict_label=verdict_label,
            is_same_meaning=parsed.is_same_meaning,
            is_shorter=is_shorter,
            meaning_similarity_score=parsed.meaning_similarity_score,
            word_count_a=word_count_a,
            word_count_b=word_count_b,
            word_delta=word_delta,
            char_count_a=char_count_a,
            char_count_b=char_count_b,
            length_change_percent=length_change_percent,
            verdict_summary=parsed.verdict_summary,
            shared_core_points=parsed.shared_core_points,
            key_differences=parsed.key_differences,
            preservation_report=preservation_report,
        )


def get_meaning_matcher_service(
    settings: Settings = Depends(get_settings),
    groq_service: GroqService = Depends(get_groq_service),
) -> MeaningMatcherService:
    """FastAPI dependency returning a MeaningMatcherService wired with shared GroqService."""
    return MeaningMatcherService(settings=settings, groq_service=groq_service)
