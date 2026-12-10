from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.config import get_settings
from app.schemas.humanizer import PreservationReport


class MeaningMatchVerdict(str, Enum):
    """Categorical verdict comparing meaning and length of two paragraphs."""

    SAME_MEANING_SHORTER = "same_meaning_shorter"
    SAME_MEANING_SIMILAR_LENGTH = "same_meaning_similar_length"
    SAME_MEANING_LONGER = "same_meaning_longer"
    PARTIALLY_SIMILAR = "partially_similar"
    DIFFERENT_MEANING = "different_meaning"


class ShortenLevel(str, Enum):
    """Target condensation levels for AI text shortening."""

    LIGHT = "light"
    MODERATE = "moderate"
    CONCISE = "concise"


def _validate_non_empty_limited_text(value: str, *, field_label: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError(
            f"{field_label} must not be empty or contain only whitespace."
        )
    max_characters = get_settings().MAX_INPUT_CHARACTERS
    if len(stripped) > max_characters:
        raise ValueError(
            f"{field_label} exceeds the maximum allowed length of {max_characters} characters."
        )
    return stripped


class MeaningMatchRequest(BaseModel):
    """Request payload for comparing semantic meaning and length between two paragraphs."""

    model_config = ConfigDict(
        str_strip_whitespace=False,
        json_schema_extra={
            "example": {
                "text_a": (
                    "In order to achieve a significant improvement in overall team "
                    "productivity, it is essential that department members communicate "
                    "regularly and share project updates."
                ),
                "text_b": (
                    "Regular communication and shared project updates help teams boost "
                    "productivity."
                ),
                "preserve_citations": True,
            }
        },
    )

    text_a: str = Field(..., description="First paragraph (original or reference text).")
    text_b: str = Field(..., description="Second paragraph (shortened or comparison text).")
    preserve_citations: bool = Field(
        default=True,
        description="Whether to check citation preservation between the two paragraphs.",
    )

    @field_validator("text_a")
    @classmethod
    def validate_text_a(cls, value: str) -> str:
        return _validate_non_empty_limited_text(value, field_label="Paragraph A")

    @field_validator("text_b")
    @classmethod
    def validate_text_b(cls, value: str) -> str:
        return _validate_non_empty_limited_text(value, field_label="Paragraph B")


class StructuredMeaningMatchOutput(BaseModel):
    """Validated structured JSON output returned by the Groq meaning-match evaluator."""

    model_config = ConfigDict(extra="forbid")

    is_same_meaning: bool = Field(
        ...,
        description="Whether Paragraph B conveys essentially the same core meaning as Paragraph A.",
    )
    meaning_similarity_score: int = Field(
        ...,
        ge=0,
        le=100,
        description="Editorial estimate (0-100) of semantic similarity.",
    )
    verdict_summary: str = Field(
        ...,
        min_length=1,
        description="Clear explanation of whether the paragraphs share the same meaning and how they differ.",
    )
    shared_core_points: list[str] = Field(
        default_factory=list,
        description="Core ideas shared by both paragraphs.",
    )
    key_differences: list[str] = Field(
        default_factory=list,
        description="Meaning differences, omitted facts, or added claims (empty if equivalent).",
    )

    @field_validator("verdict_summary")
    @classmethod
    def strip_summary(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("verdict_summary must not be empty.")
        return stripped


class MeaningMatchResponse(BaseModel):
    """Full comparison result combining semantic meaning match, length metrics, and preservation checks."""

    success: bool = True
    text_a: str
    text_b: str
    verdict: MeaningMatchVerdict
    verdict_label: str
    is_same_meaning: bool
    is_shorter: bool
    meaning_similarity_score: int = Field(..., ge=0, le=100)
    word_count_a: int = Field(..., ge=0)
    word_count_b: int = Field(..., ge=0)
    word_delta: int
    char_count_a: int = Field(..., ge=0)
    char_count_b: int = Field(..., ge=0)
    length_change_percent: float
    verdict_summary: str
    shared_core_points: list[str] = Field(default_factory=list)
    key_differences: list[str] = Field(default_factory=list)
    preservation_report: PreservationReport
    disclaimer: str = Field(
        default=(
            "Meaning similarity is an editorial estimate; word/character deltas and "
            "number, date, citation, and code checks are deterministic."
        )
    )
