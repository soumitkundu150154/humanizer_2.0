from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.config import get_settings
from app.schemas.humanizer import PreservationReport, WordCount, WritingStyle
from app.schemas.meaning_matcher import MeaningMatchResponse, ShortenLevel


class ShortenRequest(BaseModel):
    """Request payload for AI text shortening with optional Meaning Matcher check."""

    model_config = ConfigDict(
        str_strip_whitespace=False,
        json_schema_extra={
            "example": {
                "text": (
                    "In order to ensure that all cross-functional teams remain aligned "
                    "throughout the duration of the quarterly planning cycle, it is very "
                    "important that project leads share concise weekly status updates."
                ),
                "style": "professional",
                "shorten_level": "moderate",
                "preserve_meaning": True,
                "preserve_citations": True,
                "compare_meaning": True,
            }
        },
    )

    text: str = Field(..., description="Source text to shorten while preserving meaning.")
    style: WritingStyle = Field(
        default=WritingStyle.PROFESSIONAL,
        description="Target writing style for the shortened text.",
    )
    shorten_level: ShortenLevel = Field(
        default=ShortenLevel.MODERATE,
        description="Target reduction level: light, moderate, or concise.",
    )
    preserve_meaning: bool = Field(default=True)
    preserve_citations: bool = Field(default=True)
    compare_meaning: bool = Field(
        default=True,
        description="Automatically run Meaning Matcher on original vs. shortened text.",
    )

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Text must not be empty or contain only whitespace.")
        max_characters = get_settings().MAX_INPUT_CHARACTERS
        if len(stripped) > max_characters:
            raise ValueError(
                f"Text exceeds the maximum allowed length of {max_characters} characters."
            )
        return stripped


class ShortenResponse(BaseModel):
    """Response payload for AI text shortening."""

    success: bool = True
    original_text: str
    rewritten_text: str
    style: WritingStyle
    shorten_level: ShortenLevel
    word_count: WordCount
    length_change_percent: float
    changes_summary: list[str] = Field(default_factory=list)
    preservation_report: PreservationReport | None = None
    meaning_match: MeaningMatchResponse | None = None
