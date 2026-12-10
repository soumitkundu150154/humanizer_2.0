"""Prompt engineering templates and builders."""

from app.prompts.analysis import ANALYSIS_SYSTEM_PROMPT, build_analysis_messages
from app.prompts.evaluation import EVALUATION_SYSTEM_PROMPT, build_evaluation_messages
from app.prompts.humanizer import (
    INTENSITY_INSTRUCTIONS,
    STYLE_INSTRUCTIONS,
    SYSTEM_PROMPT,
    build_alternatives_messages,
    build_humanizer_messages,
    escape_delimiter_tag,
)
from app.prompts.meaning_matcher import (
    MEANING_MATCHER_SYSTEM_PROMPT,
    build_meaning_match_messages,
)
from app.prompts.shorten import (
    SHORTEN_LEVEL_INSTRUCTIONS,
    SHORTEN_SYSTEM_PROMPT,
    build_shorten_messages,
)

__all__ = [
    "ANALYSIS_SYSTEM_PROMPT",
    "EVALUATION_SYSTEM_PROMPT",
    "INTENSITY_INSTRUCTIONS",
    "MEANING_MATCHER_SYSTEM_PROMPT",
    "SHORTEN_LEVEL_INSTRUCTIONS",
    "SHORTEN_SYSTEM_PROMPT",
    "STYLE_INSTRUCTIONS",
    "SYSTEM_PROMPT",
    "build_alternatives_messages",
    "build_analysis_messages",
    "build_evaluation_messages",
    "build_humanizer_messages",
    "build_meaning_match_messages",
    "build_shorten_messages",
    "escape_delimiter_tag",
]
