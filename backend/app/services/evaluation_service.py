from typing import Any

from app.core.config import Settings, get_settings
from app.core.exceptions import BadGatewayError
from app.prompts.evaluation import build_evaluation_messages
from app.schemas.humanizer import (
    EvaluationStatus,
    HumanizeIntensity,
    PreservationReport,
    QualityDimensionScore,
    QualityEvaluationDimensions,
    QualityReport,
    StructuredQualityEvaluationOutput,
    WritingStyle,
)
from app.services.groq_service import GroqService, parse_structured_output

SCORE_PAIR_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "before": {"type": "integer"},
        "after": {"type": "integer"},
    },
    "required": ["before", "after"],
    "additionalProperties": False,
}

EVALUATION_OUTPUT_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "clarity": SCORE_PAIR_JSON_SCHEMA,
        "readability": SCORE_PAIR_JSON_SCHEMA,
        "sentence_flow": SCORE_PAIR_JSON_SCHEMA,
        "conciseness": SCORE_PAIR_JSON_SCHEMA,
        "tone_consistency": SCORE_PAIR_JSON_SCHEMA,
        "grammar_and_expression": SCORE_PAIR_JSON_SCHEMA,
        "overall_assessment": {"type": "string"},
        "main_improvements": {"type": "array", "items": {"type": "string"}},
        "remaining_suggestions": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "clarity",
        "readability",
        "sentence_flow",
        "conciseness",
        "tone_consistency",
        "grammar_and_expression",
        "overall_assessment",
        "main_improvements",
        "remaining_suggestions",
    ],
    "additionalProperties": False,
}


class QualityEvaluationService:
    """Isolated post-rewrite editorial quality evaluation service."""

    def __init__(
        self,
        settings: Settings | None = None,
        groq_service: GroqService | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.groq_service = groq_service or GroqService(settings=self.settings)

    async def evaluate(
        self,
        *,
        original_text: str,
        rewritten_text: str,
        style: WritingStyle,
        intensity: HumanizeIntensity,
        preservation_report: PreservationReport,
    ) -> QualityReport:
        """Compare original and rewritten text using an isolated evaluation call."""
        preservation_warnings = list(preservation_report.meaning_preservation.warnings)
        messages = build_evaluation_messages(
            original_text=original_text,
            rewritten_text=rewritten_text,
            style=style,
            intensity=intensity,
        )

        try:
            completion = await self.groq_service.generate_structured_completion(
                messages=messages,
                json_schema=EVALUATION_OUTPUT_JSON_SCHEMA,
                schema_name="quality_evaluation_response",
                temperature=0.2,
            )
            parsed = parse_structured_output(
                completion.content,
                StructuredQualityEvaluationOutput,
                stage="quality_evaluation",
            )
        except BadGatewayError:
            return QualityReport(
                status=EvaluationStatus.UNAVAILABLE,
                dimensions=None,
                overall_assessment=(
                    "Quality evaluation is unavailable because the evaluator "
                    "returned an invalid or empty response."
                ),
                main_improvements=[],
                remaining_suggestions=[],
                preservation_warnings=preservation_warnings,
            )

        dimensions = QualityEvaluationDimensions(
            clarity=QualityDimensionScore(
                before=parsed.clarity.before, after=parsed.clarity.after
            ),
            readability=QualityDimensionScore(
                before=parsed.readability.before, after=parsed.readability.after
            ),
            sentence_flow=QualityDimensionScore(
                before=parsed.sentence_flow.before, after=parsed.sentence_flow.after
            ),
            conciseness=QualityDimensionScore(
                before=parsed.conciseness.before, after=parsed.conciseness.after
            ),
            tone_consistency=QualityDimensionScore(
                before=parsed.tone_consistency.before,
                after=parsed.tone_consistency.after,
            ),
            grammar_and_expression=QualityDimensionScore(
                before=parsed.grammar_and_expression.before,
                after=parsed.grammar_and_expression.after,
            ),
        )

        return QualityReport(
            status=EvaluationStatus.COMPLETED,
            dimensions=dimensions,
            overall_assessment=parsed.overall_assessment,
            main_improvements=parsed.main_improvements,
            remaining_suggestions=parsed.remaining_suggestions,
            preservation_warnings=preservation_warnings,
        )
