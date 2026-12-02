from collections import Counter
from dataclasses import dataclass
import re
from typing import Any

from app.core.config import Settings, get_settings
from app.prompts.analysis import build_analysis_messages
from app.schemas.humanizer import WritingAnalysis, WritingStyle
from app.services.groq_service import GroqService, parse_structured_output

SENTENCE_SPLIT_RE = re.compile(r"[.!?]+(?:\s+|$)")
WORD_RE = re.compile(r"\b[A-Za-z0-9']+\b")
CITATION_RE = re.compile(
    r"(?:\([A-Z][A-Za-z-]+(?:\s+(?:and|&)\s+[A-Z][A-Za-z-]+|\s+et al\.)?,\s*\d{4}[a-z]?(?:,\s*pp?\.\s*\d+(?:-\d+)?)?\)|\[\d+(?:\s*[-,]\s*\d+)*\]|https?://\S+)"
)
NUMBER_RE = re.compile(r"(?:[$€£¥]\s*)?\b\d[\d,]*(?:\.\d+)?%?")
CODE_OR_FORMULA_RE = re.compile(r"(?:`[^`]+`|\b[a-z]+_[a-z0-9_]+\b|[A-Za-z0-9_]+\s*=\s*[-+*/A-Za-z0-9_.()]+)")

DIMENSION_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "score": {"type": ["integer", "null"]},
        "observation": {"type": "string"},
    },
    "required": ["score", "observation"],
    "additionalProperties": False,
}

ANALYSIS_OUTPUT_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "clarity": DIMENSION_JSON_SCHEMA,
        "readability": DIMENSION_JSON_SCHEMA,
        "sentence_structure": DIMENSION_JSON_SCHEMA,
        "flow": DIMENSION_JSON_SCHEMA,
        "conciseness": DIMENSION_JSON_SCHEMA,
        "grammar_and_expression": DIMENSION_JSON_SCHEMA,
        "tone_consistency": DIMENSION_JSON_SCHEMA,
        "repetition": {
            "type": "object",
            "properties": {
                "detected": {"type": "boolean"},
                "examples": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["detected", "examples"],
            "additionalProperties": False,
        },
        "improvement_opportunities": {
            "type": "array",
            "items": {"type": "string"},
        },
    },
    "required": [
        "clarity",
        "readability",
        "sentence_structure",
        "flow",
        "conciseness",
        "grammar_and_expression",
        "tone_consistency",
        "repetition",
        "improvement_opportunities",
    ],
    "additionalProperties": False,
}


@dataclass(frozen=True, slots=True)
class TextCharacteristics:
    """Deterministic structural characteristics extracted from submitted text."""

    word_count: int
    sentence_count: int
    avg_sentence_length: float
    long_sentence_count: int
    has_citations: bool
    has_numbers_or_metrics: bool
    has_code_or_formulas: bool
    repeated_phrases: tuple[str, ...]
    content_type: str


def _find_repeated_trigrams(words: list[str], limit: int = 3) -> tuple[str, ...]:
    """Identify repeated 3-word phrases in lowercase text."""
    lowered = [w.lower() for w in words]
    if len(lowered) < 6:
        return ()
    trigrams = [
        f"{lowered[i]} {lowered[i + 1]} {lowered[i + 2]}"
        for i in range(len(lowered) - 2)
    ]
    counts = Counter(trigrams)
    repeated = [phrase for phrase, count in counts.items() if count >= 2]
    return tuple(repeated[:limit])


def inspect_text_characteristics(text: str) -> TextCharacteristics:
    """Compute lightweight deterministic writing characteristics without LLM calls."""
    sentences = [s.strip() for s in SENTENCE_SPLIT_RE.split(text) if s.strip()]
    sentence_count = max(len(sentences), 1)
    words = WORD_RE.findall(text)
    word_count = len(words)
    avg_sentence_length = round(word_count / sentence_count, 1)
    long_sentence_count = sum(
        1 for sentence in sentences if len(WORD_RE.findall(sentence)) >= 28
    )

    has_citations = bool(CITATION_RE.search(text))
    has_numbers_or_metrics = bool(NUMBER_RE.search(text))
    has_code_or_formulas = bool(CODE_OR_FORMULA_RE.search(text))
    repeated_phrases = _find_repeated_trigrams(words)

    if word_count <= 20:
        content_type = "short_snippet"
    elif has_code_or_formulas:
        content_type = "technical_or_analytical"
    elif has_citations:
        content_type = "academic_or_referenced"
    elif sentence_count >= 3:
        content_type = "multi_sentence_prose"
    else:
        content_type = "general_prose"

    return TextCharacteristics(
        word_count=word_count,
        sentence_count=sentence_count,
        avg_sentence_length=avg_sentence_length,
        long_sentence_count=long_sentence_count,
        has_citations=has_citations,
        has_numbers_or_metrics=has_numbers_or_metrics,
        has_code_or_formulas=has_code_or_formulas,
        repeated_phrases=repeated_phrases,
        content_type=content_type,
    )


class WritingAnalysisService:
    """Service that performs structured pre-rewrite writing analysis via Groq."""

    def __init__(
        self,
        settings: Settings | None = None,
        groq_service: GroqService | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.groq_service = groq_service or GroqService(settings=self.settings)

    async def analyze(self, text: str, style: WritingStyle) -> WritingAnalysis:
        """Analyze submitted text for genuine strengths and weaknesses."""
        messages = build_analysis_messages(text, style)
        completion = await self.groq_service.generate_structured_completion(
            messages=messages,
            json_schema=ANALYSIS_OUTPUT_JSON_SCHEMA,
            schema_name="writing_analysis_response",
            temperature=0.2,
        )
        return parse_structured_output(
            completion.content, WritingAnalysis, stage="writing_analysis"
        )
