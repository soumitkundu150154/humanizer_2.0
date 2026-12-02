from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.config import get_settings


class WritingStyle(str, Enum):
    """Supported target writing styles for text humanization."""

    ACADEMIC = "academic"
    PROFESSIONAL = "professional"
    CONVERSATIONAL = "conversational"
    SIMPLE = "simple"
    TECHNICAL = "technical"


class HumanizeIntensity(str, Enum):
    """Supported rewriting intensity levels."""

    LIGHT = "light"
    MODERATE = "moderate"
    STRONG = "strong"


class PreservationStatus(str, Enum):
    """Status values for deterministic and estimated preservation checks."""

    PASSED = "passed"
    REVIEW = "review"
    UNAVAILABLE = "unavailable"


class EvaluationStatus(str, Enum):
    """Status values for post-rewrite quality evaluation."""

    COMPLETED = "completed"
    UNAVAILABLE = "unavailable"


class HumanizeRequest(BaseModel):
    """Request payload for humanizing input text."""

    model_config = ConfigDict(
        str_strip_whitespace=False,
        json_schema_extra={
            "example": {
                "text": (
                    "The utilization of artificial intelligence has significantly "
                    "transformed the educational sector by providing students with "
                    "innovative opportunities for learning and knowledge acquisition."
                ),
                "style": "academic",
                "intensity": "moderate",
                "preserve_meaning": True,
                "preserve_citations": True,
                "include_analysis": False,
                "include_alternatives": False,
                "alternative_count": 1,
            }
        },
    )

    text: str = Field(
        ...,
        description="Source text to rewrite naturally while preserving user intent.",
    )
    style: WritingStyle = Field(
        ...,
        description=(
            "Target writing style: academic, professional, conversational, "
            "simple, or technical."
        ),
    )
    intensity: HumanizeIntensity = Field(
        ...,
        description="Rewriting intensity: light, moderate, or strong.",
    )
    preserve_meaning: bool = Field(
        default=True,
        description="Whether to strictly preserve the original meaning.",
    )
    preserve_citations: bool = Field(
        default=True,
        description="Whether to preserve inline citations and references.",
    )
    include_analysis: bool = Field(
        default=False,
        description="Run pre-rewrite writing analysis and post-rewrite quality evaluation.",
    )
    include_alternatives: bool = Field(
        default=False,
        description="Generate up to 2 distinct alternative phrasing rewrites.",
    )
    alternative_count: int = Field(
        default=1,
        ge=1,
        le=2,
        description="Number of alternative rewrites to generate when include_alternatives is true (1 or 2).",
    )

    @field_validator("style", "intensity", mode="before")
    @classmethod
    def strip_enum_whitespace(cls, value: Any) -> Any:
        """Strip leading and trailing whitespace on string enum inputs."""
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        """Reject empty or oversized text while preserving internal formatting."""
        stripped = value.strip()
        if not stripped:
            raise ValueError("Text must not be empty or contain only whitespace.")

        max_characters = get_settings().MAX_INPUT_CHARACTERS
        if len(stripped) > max_characters:
            raise ValueError(
                f"Text exceeds the maximum allowed length of {max_characters} characters."
            )

        return stripped


class StructuredHumanizeOutput(BaseModel):
    """Validated structured JSON output produced by the rewriting LLM."""

    model_config = ConfigDict(extra="forbid")

    rewritten_text: str = Field(
        ...,
        description="The improved, naturally written version of the input text.",
    )
    changes_summary: list[str] = Field(
        default_factory=list,
        description="Concise list of editorial improvements made.",
    )

    @field_validator("rewritten_text")
    @classmethod
    def validate_rewritten_text(cls, value: str) -> str:
        """Ensure the model produced non-empty rewritten text."""
        stripped = value.strip()
        if not stripped:
            raise ValueError("Model returned empty rewritten_text.")
        return stripped


class AnalysisDimension(BaseModel):
    """Single editorial writing-analysis dimension."""

    model_config = ConfigDict(extra="forbid")

    score: int | None = Field(
        default=None,
        ge=0,
        le=100,
        description="Editorial estimate (0-100), or null if not confidently assessable.",
    )
    observation: str = Field(
        ...,
        min_length=1,
        description="Concise, grounded observation based on the submitted text.",
    )

    @field_validator("observation")
    @classmethod
    def validate_observation(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Observation must not be empty.")
        return stripped


class RepetitionFinding(BaseModel):
    """Repetition diagnostics from pre-rewrite writing analysis."""

    model_config = ConfigDict(extra="forbid")

    detected: bool = Field(..., description="Whether repetitive phrasing was detected.")
    examples: list[str] = Field(
        default_factory=list,
        description="Examples of repeated phrases actually observed in the text.",
    )


class WritingAnalysis(BaseModel):
    """Structured pre-rewrite editorial analysis of submitted text."""

    model_config = ConfigDict(extra="forbid")

    clarity: AnalysisDimension
    readability: AnalysisDimension
    sentence_structure: AnalysisDimension
    flow: AnalysisDimension
    conciseness: AnalysisDimension
    grammar_and_expression: AnalysisDimension
    tone_consistency: AnalysisDimension
    repetition: RepetitionFinding
    improvement_opportunities: list[str] = Field(default_factory=list)
    editorial_note: str = Field(
        default=(
            "Scores are editorial estimates for guidance only, not scientific "
            "measurements or AI-detection metrics."
        )
    )


class MeaningPreservationResult(BaseModel):
    """Structured outcome of meaning and factual element preservation checks."""

    status: PreservationStatus = Field(
        ...,
        description="Preservation check outcome: passed, review, or unavailable.",
    )
    warnings: list[str] = Field(
        default_factory=list,
        description="Specific warnings when numbers, dates, citations, or entities may have changed.",
    )
    assessment_note: str = Field(
        default=(
            "Deterministic checks verify identifiable numbers, dates, citations, "
            "code, and key entities; semantic equivalence is an estimated assessment."
        )
    )


class PreservationReport(BaseModel):
    """Preservation report comparing original and rewritten text."""

    meaning_preservation: MeaningPreservationResult
    preserved_elements: list[str] = Field(default_factory=list)
    flagged_elements: list[str] = Field(default_factory=list)


class QualityScoreInput(BaseModel):
    """Raw before/after scores returned by the isolated evaluation model."""

    model_config = ConfigDict(extra="forbid")

    before: int = Field(..., ge=0, le=100)
    after: int = Field(..., ge=0, le=100)


class QualityDimensionScore(BaseModel):
    """Before/after editorial score pair with computed improvement delta."""

    before: int = Field(..., ge=0, le=100)
    after: int = Field(..., ge=0, le=100)
    improvement: int = Field(default=0, ge=-100, le=100)

    @model_validator(mode="after")
    def compute_improvement(self) -> "QualityDimensionScore":
        """Guarantee improvement equals after - before without fabrication."""
        self.improvement = self.after - self.before
        return self


class QualityEvaluationDimensions(BaseModel):
    """Evaluated editorial quality dimensions comparing original and rewritten text."""

    clarity: QualityDimensionScore
    readability: QualityDimensionScore
    sentence_flow: QualityDimensionScore
    conciseness: QualityDimensionScore
    tone_consistency: QualityDimensionScore
    grammar_and_expression: QualityDimensionScore


class StructuredQualityEvaluationOutput(BaseModel):
    """Validated structured JSON output produced by the isolated evaluation stage."""

    model_config = ConfigDict(extra="forbid")

    clarity: QualityScoreInput
    readability: QualityScoreInput
    sentence_flow: QualityScoreInput
    conciseness: QualityScoreInput
    tone_consistency: QualityScoreInput
    grammar_and_expression: QualityScoreInput
    overall_assessment: str = Field(..., min_length=1)
    main_improvements: list[str] = Field(default_factory=list)
    remaining_suggestions: list[str] = Field(default_factory=list)

    @field_validator("overall_assessment")
    @classmethod
    def validate_overall_assessment(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("overall_assessment must not be empty.")
        return stripped


class QualityReport(BaseModel):
    """Post-rewrite quality evaluation report."""

    status: EvaluationStatus = Field(default=EvaluationStatus.COMPLETED)
    dimensions: QualityEvaluationDimensions | None = None
    overall_assessment: str
    main_improvements: list[str] = Field(default_factory=list)
    remaining_suggestions: list[str] = Field(default_factory=list)
    preservation_warnings: list[str] = Field(default_factory=list)
    disclaimer: str = Field(
        default=(
            "Editorial quality estimates only; not objective guarantees or "
            "AI-detection probabilities."
        )
    )


class StructuredAlternativeItem(BaseModel):
    """Single alternative item returned by the LLM."""

    model_config = ConfigDict(extra="forbid")

    rewritten_text: str = Field(..., min_length=1)
    approach: str = Field(..., min_length=1)

    @field_validator("rewritten_text", "approach")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Alternative text and approach must not be empty.")
        return stripped


class StructuredAlternativesOutput(BaseModel):
    """Validated structured JSON output for alternative rewrites."""

    model_config = ConfigDict(extra="forbid")

    alternatives: list[StructuredAlternativeItem] = Field(default_factory=list)


class AlternativeRewrite(BaseModel):
    """Validated alternative rewrite returned to the client."""

    rewritten_text: str
    approach: str
    word_count: int = Field(..., ge=0)
    preservation_status: PreservationStatus
    preservation_warnings: list[str] = Field(default_factory=list)


class WordCount(BaseModel):
    """Word count comparison between original and rewritten text."""

    original: int = Field(..., ge=0, description="Word count of the original text.")
    rewritten: int = Field(..., ge=0, description="Word count of the rewritten text.")


class HumanizeResponse(BaseModel):
    """Standardized response payload for text humanization."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "success": True,
                "original_text": (
                    "The utilization of artificial intelligence has significantly "
                    "transformed the educational sector by providing students with "
                    "innovative opportunities for learning and knowledge acquisition."
                ),
                "rewritten_text": (
                    "Artificial intelligence has reshaped education by giving students "
                    "new ways to learn and build knowledge."
                ),
                "style": "academic",
                "word_count": {
                    "original": 22,
                    "rewritten": 16,
                },
                "changes_summary": [
                    "Replaced nominalizations with direct verbs",
                    "Improved sentence clarity and flow",
                ],
            }
        }
    )

    success: bool = Field(default=True, description="Indicates whether humanization succeeded.")
    original_text: str = Field(..., description="Validated original text submitted by the client.")
    rewritten_text: str = Field(..., description="Humanized output text.")
    style: WritingStyle = Field(..., description="Applied writing style.")
    word_count: WordCount = Field(..., description="Word counts for original and rewritten text.")
    changes_summary: list[str] | None = Field(
        default=None,
        description="Optional summary of editorial improvements applied.",
    )
    analysis: WritingAnalysis | None = Field(
        default=None,
        description="Pre-rewrite editorial writing analysis (when include_analysis is true).",
    )
    preservation_report: PreservationReport | None = Field(
        default=None,
        description="Deterministic and estimated preservation validation report.",
    )
    quality_report: QualityReport | None = Field(
        default=None,
        description="Post-rewrite isolated editorial quality report (when include_analysis is true).",
    )
    alternatives: list[AlternativeRewrite] | None = Field(
        default=None,
        description="Optional distinct alternative rewrites (when include_alternatives is true).",
    )


class ErrorDetail(BaseModel):
    """Structured error information returned on failed API requests."""

    code: str = Field(..., description="Machine-readable error identifier.")
    message: str = Field(..., description="Human-readable summary of the error.")
    status_code: int = Field(..., description="HTTP status code associated with the error.")
    details: Any = Field(
        default=None,
        description="Optional structured details (such as field validation errors).",
    )


class ErrorResponse(BaseModel):
    """Standardized error envelope returned by all error handlers."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "success": False,
                "error": {
                    "code": "service_unavailable",
                    "message": (
                        "The AI humanization engine is not configured. "
                        "Set GROQ_API_KEY in the backend environment to enable humanization."
                    ),
                    "status_code": 503,
                    "details": None,
                },
            }
        }
    )

    success: bool = Field(default=False, description="Always false for error responses.")
    error: ErrorDetail = Field(..., description="Structured error details.")
