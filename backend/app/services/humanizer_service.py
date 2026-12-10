from difflib import SequenceMatcher
import re
from typing import Any

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import AIServiceNotConfiguredError
from app.prompts.humanizer import build_alternatives_messages, build_humanizer_messages
from app.prompts.shorten import build_shorten_messages
from app.schemas.humanizer import (
    AlternativeRewrite,
    HumanizeIntensity,
    HumanizeRequest,
    HumanizeResponse,
    PreservationStatus,
    StructuredAlternativesOutput,
    StructuredHumanizeOutput,
    WordCount,
    WritingAnalysis,
)
from app.schemas.meaning_matcher import MeaningMatchRequest
from app.schemas.shorten import ShortenRequest, ShortenResponse
from app.services.analysis_service import (
    WritingAnalysisService,
    inspect_text_characteristics,
)
from app.services.evaluation_service import QualityEvaluationService
from app.services.groq_service import (
    GroqService,
    get_groq_service,
    parse_structured_output,
)
from app.services.meaning_matcher_service import MeaningMatcherService
from app.services.preservation_service import PreservationValidator
from app.services.prompt_selector import PromptSelector

INTENSITY_TEMPERATURES: dict[HumanizeIntensity, float] = {
    HumanizeIntensity.LIGHT: 0.3,
    HumanizeIntensity.MODERATE: 0.5,
    HumanizeIntensity.STRONG: 0.7,
}

HUMANIZER_OUTPUT_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "rewritten_text": {"type": "string"},
        "changes_summary": {
            "type": "array",
            "items": {"type": "string"},
        },
    },
    "required": ["rewritten_text", "changes_summary"],
    "additionalProperties": False,
}

ALTERNATIVES_OUTPUT_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "alternatives": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "rewritten_text": {"type": "string"},
                    "approach": {"type": "string"},
                },
                "required": ["rewritten_text", "approach"],
                "additionalProperties": False,
            },
        }
    },
    "required": ["alternatives"],
    "additionalProperties": False,
}


def count_words(text: str) -> int:
    """Count whitespace-delimited words in a string."""
    return len(text.split())


def _normalize_for_similarity(text: str) -> str:
    return re.sub(r"\W+", " ", text.lower()).strip()


def _is_near_duplicate(candidate: str, existing_texts: list[str]) -> bool:
    """Detect exact or near-duplicate rewrites (>= 92% normalized similarity)."""
    norm_candidate = _normalize_for_similarity(candidate)
    if not norm_candidate:
        return True

    candidate_words = norm_candidate.split()
    for existing in existing_texts:
        norm_existing = _normalize_for_similarity(existing)
        if norm_candidate == norm_existing:
            return True
        if len(candidate_words) >= 4 and len(norm_existing.split()) >= 4:
            if SequenceMatcher(None, norm_candidate, norm_existing).ratio() >= 0.92:
                return True
    return False


class HumanizerService:
    """Orchestrates analysis, strategy selection, Groq rewriting, preservation checks, and evaluation."""

    def __init__(
        self,
        settings: Settings | None = None,
        groq_service: GroqService | None = None,
        analysis_service: WritingAnalysisService | None = None,
        prompt_selector: PromptSelector | None = None,
        preservation_validator: PreservationValidator | None = None,
        evaluation_service: QualityEvaluationService | None = None,
        meaning_matcher_service: MeaningMatcherService | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.groq_service = groq_service or GroqService(settings=self.settings)
        self.analysis_service = analysis_service or WritingAnalysisService(
            settings=self.settings, groq_service=self.groq_service
        )
        self.prompt_selector = prompt_selector or PromptSelector()
        self.preservation_validator = preservation_validator or PreservationValidator()
        self.evaluation_service = evaluation_service or QualityEvaluationService(
            settings=self.settings, groq_service=self.groq_service
        )
        self.meaning_matcher_service = meaning_matcher_service or MeaningMatcherService(
            settings=self.settings,
            groq_service=self.groq_service,
            preservation_validator=self.preservation_validator,
        )

    async def _generate_alternatives(
        self,
        request: HumanizeRequest,
        *,
        primary_rewrite: str,
        strategy_guidance: str,
    ) -> list[AlternativeRewrite]:
        """Generate up to alternative_count distinct, validated alternative rewrites."""
        messages = build_alternatives_messages(
            request,
            primary_rewrite=primary_rewrite,
            count=request.alternative_count,
            strategy_guidance=strategy_guidance,
        )
        alt_temperature = min(0.85, INTENSITY_TEMPERATURES[request.intensity] + 0.15)
        completion = await self.groq_service.generate_structured_completion(
            messages=messages,
            json_schema=ALTERNATIVES_OUTPUT_JSON_SCHEMA,
            schema_name="alternative_rewrites_response",
            temperature=alt_temperature,
        )
        parsed = parse_structured_output(
            completion.content, StructuredAlternativesOutput, stage="alternatives"
        )

        seen_texts = [primary_rewrite]
        accepted: list[AlternativeRewrite] = []

        for item in parsed.alternatives:
            if len(accepted) >= request.alternative_count:
                break
            if _is_near_duplicate(item.rewritten_text, seen_texts):
                continue

            alt_preservation = self.preservation_validator.validate(
                request.text,
                item.rewritten_text,
                preserve_citations=request.preserve_citations,
            )
            seen_texts.append(item.rewritten_text)
            accepted.append(
                AlternativeRewrite(
                    rewritten_text=item.rewritten_text,
                    approach=item.approach,
                    word_count=count_words(item.rewritten_text),
                    preservation_status=alt_preservation.meaning_preservation.status,
                    preservation_warnings=alt_preservation.meaning_preservation.warnings,
                )
            )

        return accepted

    async def humanize(self, request: HumanizeRequest) -> HumanizeResponse:
        """Run the writing intelligence pipeline and return the structured response."""
        if not self.settings.is_groq_configured:
            raise AIServiceNotConfiguredError()

        characteristics = inspect_text_characteristics(request.text)

        analysis: WritingAnalysis | None = None
        if request.include_analysis:
            analysis = await self.analysis_service.analyze(request.text, request.style)

        strategy = self.prompt_selector.select_strategy(
            request, characteristics, analysis
        )

        messages = build_humanizer_messages(
            request, strategy_guidance=strategy.guidance_text
        )
        completion = await self.groq_service.generate_structured_completion(
            messages=messages,
            json_schema=HUMANIZER_OUTPUT_JSON_SCHEMA,
            schema_name="humanized_text_response",
            temperature=INTENSITY_TEMPERATURES[request.intensity],
        )
        structured = parse_structured_output(
            completion.content, StructuredHumanizeOutput, stage="humanize"
        )

        preservation_report = self.preservation_validator.validate(
            request.text,
            structured.rewritten_text,
            preserve_citations=request.preserve_citations,
        )

        quality_report = None
        if request.include_analysis:
            quality_report = await self.evaluation_service.evaluate(
                original_text=request.text,
                rewritten_text=structured.rewritten_text,
                style=request.style,
                intensity=request.intensity,
                preservation_report=preservation_report,
            )

        alternatives: list[AlternativeRewrite] | None = None
        if request.include_alternatives:
            alternatives = await self._generate_alternatives(
                request,
                primary_rewrite=structured.rewritten_text,
                strategy_guidance=strategy.guidance_text,
            )

        expose_preservation = (
            request.include_analysis
            or request.include_alternatives
            or preservation_report.meaning_preservation.status == PreservationStatus.REVIEW
        )

        return HumanizeResponse(
            success=True,
            original_text=request.text,
            rewritten_text=structured.rewritten_text,
            style=request.style,
            word_count=WordCount(
                original=count_words(request.text),
                rewritten=count_words(structured.rewritten_text),
            ),
            changes_summary=structured.changes_summary,
            analysis=analysis,
            preservation_report=preservation_report if expose_preservation else None,
            quality_report=quality_report,
            alternatives=alternatives,
        )

    async def shorten(self, request: ShortenRequest) -> ShortenResponse:
        """Shorten input text via Groq and optionally run Meaning Matcher comparison."""
        if not self.settings.is_groq_configured:
            raise AIServiceNotConfiguredError()

        messages = build_shorten_messages(
            text=request.text,
            style=request.style,
            shorten_level=request.shorten_level,
            preserve_meaning=request.preserve_meaning,
            preserve_citations=request.preserve_citations,
        )
        completion = await self.groq_service.generate_structured_completion(
            messages=messages,
            json_schema=HUMANIZER_OUTPUT_JSON_SCHEMA,
            schema_name="shorten_text_response",
            temperature=0.35,
        )
        structured = parse_structured_output(
            completion.content, StructuredHumanizeOutput, stage="shorten"
        )

        preservation_report = self.preservation_validator.validate(
            request.text,
            structured.rewritten_text,
            preserve_citations=request.preserve_citations,
        )

        orig_chars = len(request.text)
        rew_chars = len(structured.rewritten_text)
        length_change_percent = (
            round(((rew_chars - orig_chars) / orig_chars) * 100, 1)
            if orig_chars > 0
            else 0.0
        )

        meaning_match = None
        if request.compare_meaning:
            meaning_match = await self.meaning_matcher_service.compare(
                MeaningMatchRequest(
                    text_a=request.text,
                    text_b=structured.rewritten_text,
                    preserve_citations=request.preserve_citations,
                )
            )

        return ShortenResponse(
            success=True,
            original_text=request.text,
            rewritten_text=structured.rewritten_text,
            style=request.style,
            shorten_level=request.shorten_level,
            word_count=WordCount(
                original=count_words(request.text),
                rewritten=count_words(structured.rewritten_text),
            ),
            length_change_percent=length_change_percent,
            changes_summary=structured.changes_summary,
            preservation_report=preservation_report,
            meaning_match=meaning_match,
        )


def get_humanizer_service(
    settings: Settings = Depends(get_settings),
    groq_service: GroqService = Depends(get_groq_service),
) -> HumanizerService:
    """FastAPI dependency returning a HumanizerService wired with shared GroqService."""
    return HumanizerService(settings=settings, groq_service=groq_service)
