from collections import Counter
import re

from app.schemas.humanizer import (
    MeaningPreservationResult,
    PreservationReport,
    PreservationStatus,
)

PERCENT_RE = re.compile(r"\b\d[\d,]*(?:\.\d+)?%")
CURRENCY_RE = re.compile(r"[$€£¥]\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:million|billion|thousand|M|B|K))?\b")
YEAR_RE = re.compile(r"\b(?:19|20)\d{2}\b")
NUMERIC_DATE_RE = re.compile(r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b")
MONTH_DATE_RE = re.compile(
    r"\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,\s*\d{4})?\b"
)
GENERAL_NUMBER_RE = re.compile(r"\b\d[\d,]*(?:\.\d+)?\b")
PARENTHETICAL_CITATION_RE = re.compile(
    r"\([A-Z][A-Za-z-]+(?:\s+(?:and|&)\s+[A-Z][A-Za-z-]+|\s+et al\.)?,\s*\d{4}[a-z]?(?:,\s*pp?\.\s*\d+(?:-\d+)?)?\)"
)
BRACKET_CITATION_RE = re.compile(r"\[\d+(?:\s*[-,]\s*\d+)*\]")
URL_RE = re.compile(r"https?://[^\s)\]>]+")
INLINE_CODE_RE = re.compile(r"`[^`]+`")
ACRONYM_RE = re.compile(r"\b[A-Z]{2,}(?:-[A-Z0-9]+)?\b")

COMMON_UPPERCASE_WORDS = frozenset({"I", "US", "UK", "EU", "UN", "AI", "OK", "AM", "PM"})


def _normalize_token(token: str) -> str:
    return re.sub(r"\s+", " ", token.strip().rstrip(".,;"))


def _missing_tokens(original: list[str], rewritten: list[str]) -> list[str]:
    orig_counts = Counter(_normalize_token(t) for t in original)
    rew_counts = Counter(_normalize_token(t) for t in rewritten)
    missing: list[str] = []
    for token, count in orig_counts.items():
        if rew_counts[token] < count:
            missing.append(token)
    return missing


def _added_tokens(original: list[str], rewritten: list[str]) -> list[str]:
    orig_counts = Counter(_normalize_token(t) for t in original)
    rew_counts = Counter(_normalize_token(t) for t in rewritten)
    added: list[str] = []
    for token, count in rew_counts.items():
        if orig_counts[token] < count:
            added.append(token)
    return added


class PreservationValidator:
    """Deterministic preservation validator comparing original and rewritten text."""

    def validate(
        self,
        original_text: str,
        rewritten_text: str,
        *,
        preserve_citations: bool = True,
    ) -> PreservationReport:
        """Compare identifiable numbers, dates, citations, code, and entities."""
        warnings: list[str] = []
        preserved_elements: list[str] = []
        flagged_elements: list[str] = []

        # 1. Percentages & currency
        orig_percents = PERCENT_RE.findall(original_text)
        rew_percents = PERCENT_RE.findall(rewritten_text)
        missing_percents = _missing_tokens(orig_percents, rew_percents)
        if orig_percents:
            if missing_percents:
                warnings.append(
                    f"Percentage value(s) missing or altered: {', '.join(missing_percents)}."
                )
                flagged_elements.extend(missing_percents)
            else:
                preserved_elements.append("Percentages")

        orig_currency = CURRENCY_RE.findall(original_text)
        rew_currency = CURRENCY_RE.findall(rewritten_text)
        missing_currency = _missing_tokens(orig_currency, rew_currency)
        if orig_currency:
            if missing_currency:
                warnings.append(
                    f"Currency value(s) missing or altered: {', '.join(missing_currency)}."
                )
                flagged_elements.extend(missing_currency)
            else:
                preserved_elements.append("Currency values")

        # 2. Dates & years
        orig_dates = (
            NUMERIC_DATE_RE.findall(original_text)
            + MONTH_DATE_RE.findall(original_text)
            + YEAR_RE.findall(original_text)
        )
        rew_dates = (
            NUMERIC_DATE_RE.findall(rewritten_text)
            + MONTH_DATE_RE.findall(rewritten_text)
            + YEAR_RE.findall(rewritten_text)
        )
        missing_dates = _missing_tokens(orig_dates, rew_dates)
        if orig_dates:
            if missing_dates:
                warnings.append(
                    f"Date or year value(s) missing or altered: {', '.join(missing_dates)}."
                )
                flagged_elements.extend(missing_dates)
            else:
                preserved_elements.append("Dates")

        # 3. General numeric values (excluding already-flagged tokens, checking drops/additions)
        orig_numbers = GENERAL_NUMBER_RE.findall(original_text)
        rew_numbers = GENERAL_NUMBER_RE.findall(rewritten_text)
        missing_numbers = _missing_tokens(orig_numbers, rew_numbers)
        added_numbers = _added_tokens(orig_numbers, rew_numbers)
        if orig_numbers:
            if missing_numbers:
                warnings.append(
                    f"Numeric value(s) appear altered or missing: {', '.join(missing_numbers)}."
                )
                flagged_elements.extend(
                    item for item in missing_numbers if item not in flagged_elements
                )
            elif not missing_percents and not missing_currency and not missing_dates:
                preserved_elements.append("Numeric values")
        if added_numbers:
            warnings.append(
                f"New numeric value(s) introduced during rewriting: {', '.join(added_numbers)}."
            )
            flagged_elements.extend(
                item for item in added_numbers if item not in flagged_elements
            )

        # 4. Citations & URLs
        orig_citations = (
            PARENTHETICAL_CITATION_RE.findall(original_text)
            + BRACKET_CITATION_RE.findall(original_text)
            + URL_RE.findall(original_text)
        )
        rew_citations = (
            PARENTHETICAL_CITATION_RE.findall(rewritten_text)
            + BRACKET_CITATION_RE.findall(rewritten_text)
            + URL_RE.findall(rewritten_text)
        )
        if orig_citations:
            missing_citations = _missing_tokens(orig_citations, rew_citations)
            if missing_citations and preserve_citations:
                warnings.append(
                    f"Citation or URL reference(s) missing or altered: {', '.join(missing_citations)}."
                )
                flagged_elements.extend(missing_citations)
            elif not missing_citations:
                preserved_elements.append("Citation references")

        # 5. Inline code / technical expressions
        orig_code = INLINE_CODE_RE.findall(original_text)
        rew_code = INLINE_CODE_RE.findall(rewritten_text)
        if orig_code:
            missing_code = _missing_tokens(orig_code, rew_code)
            if missing_code:
                warnings.append(
                    f"Inline code or technical expression(s) altered: {', '.join(missing_code)}."
                )
                flagged_elements.extend(missing_code)
            else:
                preserved_elements.append("Technical expressions")

        # 6. Acronyms / uppercase named entities (conservative check)
        orig_acronyms = [
            tok for tok in ACRONYM_RE.findall(original_text) if tok not in COMMON_UPPERCASE_WORDS
        ]
        rew_acronyms = [
            tok for tok in ACRONYM_RE.findall(rewritten_text) if tok not in COMMON_UPPERCASE_WORDS
        ]
        if orig_acronyms:
            missing_acronyms = _missing_tokens(orig_acronyms, rew_acronyms)
            if missing_acronyms:
                warnings.append(
                    f"Technical acronym(s) or named entity identifier(s) missing: {', '.join(missing_acronyms)}."
                )
                flagged_elements.extend(missing_acronyms)
            else:
                preserved_elements.append("Named entities and technical acronyms")

        status = (
            PreservationStatus.REVIEW if warnings else PreservationStatus.PASSED
        )

        return PreservationReport(
            meaning_preservation=MeaningPreservationResult(
                status=status,
                warnings=warnings,
            ),
            preserved_elements=preserved_elements,
            flagged_elements=flagged_elements,
        )
