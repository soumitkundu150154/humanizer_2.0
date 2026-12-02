import json
from types import SimpleNamespace
from typing import Any

import groq
import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.main import create_app
from app.schemas.humanizer import (
    AnalysisDimension,
    EvaluationStatus,
    HumanizeIntensity,
    HumanizeRequest,
    PreservationStatus,
    QualityDimensionScore,
    QualityScoreInput,
    RepetitionFinding,
    WritingAnalysis,
    WritingStyle,
)
from app.services.analysis_service import inspect_text_characteristics
from app.services.groq_service import GroqService, get_groq_service
from app.services.humanizer_service import HumanizerService, get_humanizer_service
from app.services.preservation_service import PreservationValidator
from app.services.prompt_selector import PromptSelector


def _sample_analysis_payload(*, clarity_score: int | None = 68) -> dict[str, Any]:
    return {
        "clarity": {
            "score": clarity_score,
            "observation": "Some expressions are indirect.",
        },
        "readability": {
            "score": 70,
            "observation": "Several sentences are longer than needed.",
        },
        "sentence_structure": {
            "score": 65,
            "observation": "Opening clauses follow a repetitive pattern.",
        },
        "flow": {
            "score": 74,
            "observation": "Transitions between clauses could be smoother.",
        },
        "conciseness": {
            "score": 60,
            "observation": "Nominalizations add extra words.",
        },
        "grammar_and_expression": {
            "score": 88,
            "observation": "Grammar is sound.",
        },
        "tone_consistency": {
            "score": 82,
            "observation": "Tone remains formal throughout.",
        },
        "repetition": {
            "detected": True,
            "examples": ["in order to"],
        },
        "improvement_opportunities": [
            "Replace wordy noun phrases with direct verbs",
            "Vary sentence openings",
        ],
    }


def _sample_evaluation_payload(
    *, clarity_before: int = 68, clarity_after: int = 86, flow_before: int = 74, flow_after: int = 70
) -> dict[str, Any]:
    return {
        "clarity": {"before": clarity_before, "after": clarity_after},
        "readability": {"before": 70, "after": 84},
        "sentence_flow": {"before": flow_before, "after": flow_after},
        "conciseness": {"before": 60, "after": 82},
        "tone_consistency": {"before": 82, "after": 85},
        "grammar_and_expression": {"before": 88, "after": 90},
        "overall_assessment": "Clearer phrasing overall with slight change in flow.",
        "main_improvements": ["Reduced wordiness", "Improved directness"],
        "remaining_suggestions": ["Verify sentence transition in final clause"],
    }


def _wire_sequenced_groq_client(
    app: Any, responses: list[str | dict[str, Any] | Exception]
) -> list[dict[str, Any]]:
    captured_calls: list[dict[str, Any]] = []
    queue = list(responses)

    class SequencedCompletions:
        async def create(self, **kwargs: Any) -> SimpleNamespace:
            captured_calls.append(kwargs)
            item = queue.pop(0)
            if isinstance(item, Exception):
                raise item
            content = json.dumps(item) if isinstance(item, dict) else item
            return SimpleNamespace(
                model=kwargs["model"],
                choices=[SimpleNamespace(message=SimpleNamespace(content=content))],
                usage=SimpleNamespace(
                    prompt_tokens=25, completion_tokens=15, total_tokens=40
                ),
            )

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=SequencedCompletions()))
    test_settings = Settings(
        GROQ_API_KEY="gsk_mocked_m4_key",
        GROQ_MODEL="openai/gpt-oss-120b",
        GROQ_MAX_RETRIES=0,
    )
    groq_service = GroqService(
        settings=test_settings, client=fake_client, retry_backoff_seconds=0.0
    )
    humanizer_service = HumanizerService(
        settings=test_settings, groq_service=groq_service
    )
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_groq_service] = lambda: groq_service
    app.dependency_overrides[get_humanizer_service] = lambda: humanizer_service
    return captured_calls


# --- 1 & 2. Writing Analysis Schema & Score Boundaries ---


def test_writing_analysis_schema_accepts_valid_and_nullable_scores() -> None:
    payload = _sample_analysis_payload(clarity_score=None)
    analysis = WritingAnalysis.model_validate(payload)
    assert analysis.clarity.score is None
    assert analysis.readability.score == 70
    assert analysis.repetition.detected is True


@pytest.mark.parametrize("invalid_score", [-1, 101])
def test_score_boundaries_reject_out_of_range_values(invalid_score: int) -> None:
    with pytest.raises(ValidationError):
        AnalysisDimension(score=invalid_score, observation="Out of bounds.")

    with pytest.raises(ValidationError):
        QualityScoreInput(before=invalid_score, after=50)

    with pytest.raises(ValidationError):
        QualityScoreInput(before=50, after=invalid_score)


# --- 6. Intelligent Prompt Selection ---


def test_prompt_selector_adapts_to_characteristics_and_analysis() -> None:
    selector = PromptSelector()
    text = (
        "In order to optimize performance, in order to optimize throughput, "
        "systems raised output by 25% in 2024 using `compute_hash()` (Smith, 2024) "
        "across a remarkably convoluted multi-clause sentence that keeps extending "
        "far beyond twenty-eight words without pausing for clarity."
    )
    request = HumanizeRequest(
        text=text,
        style=WritingStyle.TECHNICAL,
        intensity=HumanizeIntensity.STRONG,
        preserve_meaning=True,
        preserve_citations=True,
    )
    characteristics = inspect_text_characteristics(text)
    analysis = WritingAnalysis.model_validate(_sample_analysis_payload(clarity_score=60))

    strategy = selector.select_strategy(request, characteristics, analysis)

    assert strategy.style == WritingStyle.TECHNICAL
    assert strategy.intensity == HumanizeIntensity.STRONG
    assert characteristics.has_citations is True
    assert characteristics.has_numbers_or_metrics is True
    assert characteristics.has_code_or_formulas is True
    assert "Break up overly long" in strategy.guidance_text
    assert "numeric value" in strategy.guidance_text.lower()
    assert "inline code" in strategy.guidance_text.lower()
    assert "citations" in strategy.guidance_text.lower()
    assert "clarity" in strategy.guidance_text.lower()
    assert "in order to" in strategy.guidance_text


# --- 7, 8, 9, 10. Preservation Validation (Numbers, Dates, Citations, Code, Entities) ---


def test_preservation_validator_passes_when_elements_are_intact() -> None:
    validator = PreservationValidator()
    original = (
        "In 2024, NASA improved payload efficiency by 18.5% at $4.2 million "
        "using `run_pipeline()` (Smith et al., 2024)."
    )
    rewritten = (
        "NASA raised payload efficiency by 18.5% in 2024 while spending $4.2 million "
        "and running `run_pipeline()` (Smith et al., 2024)."
    )

    report = validator.validate(original, rewritten, preserve_citations=True)

    assert report.meaning_preservation.status == PreservationStatus.PASSED
    assert report.meaning_preservation.warnings == []
    assert "Percentages" in report.preserved_elements
    assert "Currency values" in report.preserved_elements
    assert "Dates" in report.preserved_elements
    assert "Citation references" in report.preserved_elements
    assert "Technical expressions" in report.preserved_elements
    assert "Named entities and technical acronyms" in report.preserved_elements


def test_preservation_validator_flags_changed_numbers_dates_citations_and_code() -> None:
    validator = PreservationValidator()
    original = (
        "Revenue grew 25% to $10 million on 03/15/2024 using `calc_v2()` (Doe, 2024)."
    )
    rewritten = (
        "Revenue grew 30% to $12 million on 04/20/2025 using `calc_v1()`."
    )

    report = validator.validate(original, rewritten, preserve_citations=True)

    assert report.meaning_preservation.status == PreservationStatus.REVIEW
    assert len(report.meaning_preservation.warnings) >= 4
    joined = " ".join(report.meaning_preservation.warnings).lower()
    assert "percentage" in joined
    assert "currency" in joined
    assert "date" in joined
    assert "citation" in joined
    assert "code" in joined


def test_preservation_warnings_surface_even_when_analysis_disabled() -> None:
    app = create_app()
    _wire_sequenced_groq_client(
        app,
        [
            {
                "rewritten_text": "Growth reached 40% in 2025.",
                "changes_summary": ["Shortened text"],
            }
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Growth reached 25% in 2024 (Smith, 2024).",
            "style": "professional",
            "intensity": "moderate",
            "include_analysis": False,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert "preservation_report" in body
    assert body["preservation_report"]["meaning_preservation"]["status"] == "review"
    assert len(body["preservation_report"]["meaning_preservation"]["warnings"]) >= 1


# --- 11, 12, 13. Optional Analysis & Quality Evaluation ---


def test_include_analysis_runs_analysis_rewrite_and_isolated_evaluation() -> None:
    app = create_app()
    captured = _wire_sequenced_groq_client(
        app,
        [
            _sample_analysis_payload(),
            {
                "rewritten_text": "AI reshapes education by giving students new ways to learn.",
                "changes_summary": ["Simplified phrasing", "Improved verb choice"],
            },
            _sample_evaluation_payload(
                clarity_before=68, clarity_after=86, flow_before=74, flow_after=70
            ),
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "The utilization of artificial intelligence transforms learning.",
            "style": "academic",
            "intensity": "moderate",
            "include_analysis": True,
            "include_alternatives": False,
        },
    )

    assert response.status_code == 200
    assert len(captured) == 3

    body = response.json()
    assert body["analysis"]["clarity"]["score"] == 68
    assert body["preservation_report"]["meaning_preservation"]["status"] == "passed"
    assert body["quality_report"]["status"] == "completed"
    # Verify computed improvement deltas (including negative delta when flow dropped)
    assert body["quality_report"]["dimensions"]["clarity"] == {
        "before": 68,
        "after": 86,
        "improvement": 18,
    }
    assert body["quality_report"]["dimensions"]["sentence_flow"] == {
        "before": 74,
        "after": 70,
        "improvement": -4,
    }
    assert "alternatives" not in body


def test_quality_dimension_score_computes_exact_delta() -> None:
    score = QualityDimensionScore(before=70, after=70, improvement=99)
    assert score.improvement == 0


def test_invalid_evaluation_output_returns_unavailable_status() -> None:
    app = create_app()
    _wire_sequenced_groq_client(
        app,
        [
            _sample_analysis_payload(),
            {
                "rewritten_text": "Clearer text.",
                "changes_summary": ["Improved clarity"],
            },
            "not valid evaluation json",
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Original text with 50% gain.",
            "style": "professional",
            "intensity": "light",
            "include_analysis": True,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["quality_report"]["status"] == EvaluationStatus.UNAVAILABLE.value
    assert body["quality_report"].get("dimensions") is None
    # Preservation warning from missing "50%" must still propagate into quality_report
    assert len(body["quality_report"]["preservation_warnings"]) >= 1


def test_invalid_analysis_output_returns_502() -> None:
    app = create_app()
    _wire_sequenced_groq_client(app, ["invalid json for analysis"])
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Sample text for analysis failure.",
            "style": "simple",
            "intensity": "light",
            "include_analysis": True,
        },
    )

    assert response.status_code == 502
    assert response.json()["error"]["code"] == "bad_gateway"


# --- 14, 15, 16. Alternatives, Count Limits, Duplicate Filtering ---


def test_alternatives_enabled_deduplicates_and_validates() -> None:
    app = create_app()
    primary = "Clear communication helps teams collaborate faster across projects."
    captured = _wire_sequenced_groq_client(
        app,
        [
            {
                "rewritten_text": primary,
                "changes_summary": ["Improved clarity"],
            },
            {
                "alternatives": [
                    {
                        # Exact/near duplicate of primary should be filtered out
                        "rewritten_text": primary,
                        "approach": "Duplicate of primary",
                    },
                    {
                        "rewritten_text": "When teams communicate clearly, cross-project collaboration speeds up.",
                        "approach": "Cause-and-effect clause opening",
                    },
                    {
                        # Near-duplicate of the previous accepted alternative
                        "rewritten_text": "When teams communicate clearly, cross-project collaboration speeds up!",
                        "approach": "Punctuation-only duplicate",
                    },
                    {
                        "rewritten_text": "Teams collaborate more quickly when everyone communicates clearly.",
                        "approach": "Active subject-first phrasing",
                    },
                ]
            },
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Clear communication is essential for faster team collaboration on projects.",
            "style": "professional",
            "intensity": "moderate",
            "include_analysis": False,
            "include_alternatives": True,
            "alternative_count": 2,
        },
    )

    assert response.status_code == 200
    assert len(captured) == 2
    body = response.json()
    assert "analysis" not in body
    assert len(body["alternatives"]) == 2
    assert body["alternatives"][0]["approach"] == "Cause-and-effect clause opening"
    assert body["alternatives"][1]["approach"] == "Active subject-first phrasing"
    assert body["alternatives"][0]["preservation_status"] == "passed"
    assert body["alternatives"][0]["word_count"] > 0


@pytest.mark.parametrize("bad_count", [0, 3, -1])
def test_alternative_count_out_of_bounds_rejected_with_422(bad_count: int) -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Valid input text.",
            "style": "professional",
            "intensity": "moderate",
            "include_alternatives": True,
            "alternative_count": bad_count,
        },
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_combined_analysis_and_alternatives_pipeline_and_no_text_in_logs(
    caplog: pytest.LogCaptureFixture,
) -> None:
    app = create_app()
    secret_user_phrase = "CONFIDENTIAL_USER_SENTENCE_DO_NOT_LOG"
    _wire_sequenced_groq_client(
        app,
        [
            _sample_analysis_payload(),
            {
                "rewritten_text": "Refined primary sentence with 2024 data.",
                "changes_summary": ["Improved clarity"],
            },
            _sample_evaluation_payload(),
            {
                "alternatives": [
                    {
                        "rewritten_text": "Alternative phrasing preserving 2024 data cleanly.",
                        "approach": "Direct active voice",
                    }
                ]
            },
        ],
    )
    client = TestClient(app)

    with caplog.at_level("INFO", logger="humanly_ai"):
        response = client.post(
            "/api/v1/humanize",
            json={
                "text": f"{secret_user_phrase} from 2024.",
                "style": "conversational",
                "intensity": "strong",
                "include_analysis": True,
                "include_alternatives": True,
                "alternative_count": 1,
            },
        )

    assert response.status_code == 200
    body = response.json()
    assert body["analysis"] is not None
    assert body["quality_report"]["status"] == "completed"
    assert body["preservation_report"]["meaning_preservation"]["status"] == "passed"
    assert len(body["alternatives"]) == 1

    assert secret_user_phrase not in caplog.text
    assert "gsk_mocked_m4_key" not in caplog.text


# --- 17. Timeout / Provider Errors During Optional Stages ---


def test_timeout_during_analysis_stage_returns_504() -> None:
    app = create_app()
    req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
    _wire_sequenced_groq_client(app, [groq.APITimeoutError(request=req)])
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Sample text.",
            "style": "academic",
            "intensity": "moderate",
            "include_analysis": True,
        },
    )

    assert response.status_code == 504
    assert response.json()["error"]["code"] == "gateway_timeout"
