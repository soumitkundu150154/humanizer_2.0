from dataclasses import dataclass

from app.schemas.humanizer import HumanizeIntensity, HumanizeRequest, WritingAnalysis, WritingStyle
from app.services.analysis_service import TextCharacteristics

STYLE_PRIORITY_NOTES: dict[WritingStyle, str] = {
    WritingStyle.ACADEMIC: (
        "Prioritize logical flow, precision, formal expression, technical accuracy, "
        "and citation preservation."
    ),
    WritingStyle.PROFESSIONAL: (
        "Prioritize clarity, concise communication, confidence, and "
        "workplace-appropriate expression."
    ),
    WritingStyle.CONVERSATIONAL: (
        "Prioritize natural expression, friendly language, and smooth sentence flow "
        "without forced slang."
    ),
    WritingStyle.SIMPLE: (
        "Prioritize straightforward vocabulary and easy-to-understand sentence construction."
    ),
    WritingStyle.TECHNICAL: (
        "Prioritize terminology, technical accuracy, logical explanations, numbers, "
        "and technical details."
    ),
}

INTENSITY_STRATEGY_NOTES: dict[HumanizeIntensity, str] = {
    HumanizeIntensity.LIGHT: (
        "Apply minimal edits and preserve original sentence structure whenever possible."
    ),
    HumanizeIntensity.MODERATE: (
        "Improve sentence construction, transitions, clarity, and readability while keeping structure."
    ),
    HumanizeIntensity.STRONG: (
        "Allow substantial sentence/paragraph restructuring for flow while preserving all claims."
    ),
}


@dataclass(frozen=True, slots=True)
class EditingStrategy:
    """Adaptive editing strategy derived from user preferences and text diagnostics."""

    style: WritingStyle
    intensity: HumanizeIntensity
    content_type: str
    focus_areas: tuple[str, ...]
    guidance_text: str


class PromptSelector:
    """Selects targeted rewriting guidance from style, intensity, and text diagnostics."""

    def select_strategy(
        self,
        request: HumanizeRequest,
        characteristics: TextCharacteristics,
        analysis: WritingAnalysis | None = None,
    ) -> EditingStrategy:
        """Build adaptive editing instructions without creating redundant prompts."""
        focus_areas: list[str] = [
            STYLE_PRIORITY_NOTES[request.style],
            INTENSITY_STRATEGY_NOTES[request.intensity],
            f"Detected content profile: {characteristics.content_type}.",
        ]

        if characteristics.long_sentence_count > 0 or characteristics.avg_sentence_length >= 22:
            focus_areas.append(
                "Break up overly long or dense sentences to improve pacing and readability."
            )

        if characteristics.repeated_phrases:
            joined = ", ".join(f'"{phrase}"' for phrase in characteristics.repeated_phrases)
            focus_areas.append(
                f"Reduce repeated phrasing observed in the draft ({joined})."
            )

        if characteristics.has_numbers_or_metrics:
            focus_areas.append(
                "Keep every numeric value, percentage, date, and measurement exact."
            )

        if characteristics.has_code_or_formulas:
            focus_areas.append(
                "Preserve inline code, identifiers, and mathematical/technical formulas verbatim."
            )

        if request.preserve_citations and characteristics.has_citations:
            focus_areas.append(
                "Preserve detected citations, references, and URLs verbatim."
            )

        if analysis is not None:
            low_dimensions = [
                name
                for name, dim in (
                    ("clarity", analysis.clarity),
                    ("readability", analysis.readability),
                    ("sentence structure", analysis.sentence_structure),
                    ("flow", analysis.flow),
                    ("conciseness", analysis.conciseness),
                    ("grammar and expression", analysis.grammar_and_expression),
                    ("tone consistency", analysis.tone_consistency),
                )
                if dim.score is not None and dim.score < 75
            ]
            if low_dimensions:
                focus_areas.append(
                    "Address weaker editorial dimensions identified in pre-rewrite analysis: "
                    + ", ".join(low_dimensions)
                    + "."
                )

            if analysis.repetition.detected and analysis.repetition.examples:
                examples = ", ".join(
                    f'"{ex}"' for ex in analysis.repetition.examples[:3]
                )
                focus_areas.append(
                    f"Vary repetitive expressions identified by analysis: {examples}."
                )

            for opportunity in analysis.improvement_opportunities[:3]:
                focus_areas.append(f"Target improvement: {opportunity}")

        guidance_text = "\n".join(f"- {item}" for item in focus_areas)

        return EditingStrategy(
            style=request.style,
            intensity=request.intensity,
            content_type=characteristics.content_type,
            focus_areas=tuple(focus_areas),
            guidance_text=guidance_text,
        )
