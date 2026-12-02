import asyncio
from dataclasses import dataclass
from functools import lru_cache
import json
import logging
import time
from typing import Any, TypeVar

import groq
from groq import AsyncGroq
from pydantic import BaseModel, ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    AIConfigurationError,
    AIServiceNotConfiguredError,
    BadGatewayError,
    GatewayTimeoutError,
    InternalServerError,
    RateLimitExceededError,
    ServiceUnavailableError,
)

logger = logging.getLogger("humanly_ai.groq")

TModel = TypeVar("TModel", bound=BaseModel)


def parse_structured_output(
    raw_content: str, schema: type[TModel], *, stage: str
) -> TModel:
    """Parse JSON string and validate against a Pydantic structured-output model."""
    try:
        parsed = json.loads(raw_content)
    except json.JSONDecodeError:
        logger.warning("Structured output JSON parsing failed stage=%s", stage)
        raise BadGatewayError(
            "The AI service returned an invalid JSON response."
        ) from None

    if not isinstance(parsed, dict):
        logger.warning("Structured output was not a JSON object stage=%s", stage)
        raise BadGatewayError(
            "The AI service returned an unexpected response structure."
        )

    try:
        return schema.model_validate(parsed)
    except ValidationError:
        logger.warning("Structured output failed schema validation stage=%s", stage)
        raise BadGatewayError(
            "The AI service returned an incomplete or invalid structured response."
        ) from None

STRICT_JSON_SCHEMA_MODELS: frozenset[str] = frozenset(
    {
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
        "meta-llama/llama-4-maverick-17b-128e-instruct",
        "meta-llama/llama-4-scout-17b-16e-instruct",
        "moonshotai/kimi-k2-instruct",
    }
)


@dataclass(frozen=True, slots=True)
class GroqCompletionResult:
    """Structured result and usage metadata returned by GroqService."""

    content: str
    model: str
    prompt_tokens: int | None
    completion_tokens: int | None
    total_tokens: int | None
    latency_ms: float


def supports_strict_json_schema(model_name: str) -> bool:
    """Return whether the configured Groq model supports strict json_schema outputs."""
    return model_name.strip() in STRICT_JSON_SCHEMA_MODELS


class GroqService:
    """Asynchronous client wrapper for Groq chat completions with safe error handling."""

    def __init__(
        self,
        settings: Settings | None = None,
        client: AsyncGroq | Any | None = None,
        retry_backoff_seconds: float = 0.4,
    ) -> None:
        self.settings = settings or get_settings()
        self._client = client
        self._retry_backoff_seconds = retry_backoff_seconds

    def _get_client(self) -> Any:
        """Lazily initialize and reuse a single AsyncGroq client."""
        if not self.settings.is_groq_configured:
            raise AIServiceNotConfiguredError()

        if self._client is None:
            # Retries are managed explicitly so rate limits (429) are never retried blindly.
            self._client = AsyncGroq(
                api_key=self.settings.GROQ_API_KEY,
                timeout=self.settings.GROQ_TIMEOUT_SECONDS,
                max_retries=0,
            )
        return self._client

    def _build_response_format(
        self, json_schema: dict[str, Any] | None, schema_name: str
    ) -> dict[str, Any]:
        """Build strict json_schema response_format when supported, else json_object."""
        if json_schema and supports_strict_json_schema(self.settings.GROQ_MODEL):
            return {
                "type": "json_schema",
                "json_schema": {
                    "name": schema_name,
                    "strict": True,
                    "schema": json_schema,
                },
            }
        return {"type": "json_object"}

    def _log_usage(
        self,
        *,
        model: str,
        latency_ms: float,
        success: bool,
        prompt_tokens: int | None = None,
        completion_tokens: int | None = None,
        total_tokens: int | None = None,
        error_type: str | None = None,
    ) -> None:
        """Log safe usage metrics without ever logging prompt text or credentials."""
        if success:
            logger.info(
                "Groq request completed success=True model=%s latency_ms=%.2f "
                "prompt_tokens=%s completion_tokens=%s total_tokens=%s",
                model,
                latency_ms,
                prompt_tokens,
                completion_tokens,
                total_tokens,
            )
        else:
            logger.warning(
                "Groq request failed success=False model=%s latency_ms=%.2f error_type=%s",
                model,
                latency_ms,
                error_type or "unknown",
            )

    @staticmethod
    def _is_retryable_exception(exc: Exception) -> bool:
        """Retry only transient connection or 5xx provider failures."""
        if isinstance(exc, (groq.APITimeoutError, groq.RateLimitError)):
            return False
        if isinstance(exc, (groq.APIConnectionError, groq.InternalServerError)):
            return True
        if isinstance(exc, groq.APIStatusError) and exc.status_code >= 500:
            return True
        return False

    async def generate_structured_completion(
        self,
        *,
        messages: list[dict[str, str]],
        json_schema: dict[str, Any],
        schema_name: str = "humanized_text_response",
        temperature: float = 0.5,
    ) -> GroqCompletionResult:
        """Execute an async Groq chat completion and return content plus usage metrics."""
        client = self._get_client()
        model = self.settings.GROQ_MODEL
        response_format = self._build_response_format(json_schema, schema_name)
        max_attempts = 1 + self.settings.GROQ_MAX_RETRIES

        start_time = time.perf_counter()

        for attempt in range(1, max_attempts + 1):
            try:
                response = await client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=temperature,
                    response_format=response_format,
                    timeout=self.settings.GROQ_TIMEOUT_SECONDS,
                )
                latency_ms = (time.perf_counter() - start_time) * 1000

                choices = getattr(response, "choices", None) or []
                if not choices:
                    self._log_usage(
                        model=model,
                        latency_ms=latency_ms,
                        success=False,
                        error_type="EmptyChoices",
                    )
                    raise BadGatewayError("The AI service returned an empty response.")

                message = getattr(choices[0], "message", None)
                content = getattr(message, "content", None)
                if not isinstance(content, str) or not content.strip():
                    self._log_usage(
                        model=model,
                        latency_ms=latency_ms,
                        success=False,
                        error_type="EmptyContent",
                    )
                    raise BadGatewayError("The AI service returned empty output.")

                usage = getattr(response, "usage", None)
                prompt_tokens = getattr(usage, "prompt_tokens", None)
                completion_tokens = getattr(usage, "completion_tokens", None)
                total_tokens = getattr(usage, "total_tokens", None)
                resolved_model = getattr(response, "model", None) or model

                self._log_usage(
                    model=resolved_model,
                    latency_ms=latency_ms,
                    success=True,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                    total_tokens=total_tokens,
                )

                return GroqCompletionResult(
                    content=content,
                    model=resolved_model,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                    total_tokens=total_tokens,
                    latency_ms=latency_ms,
                )

            except BadGatewayError:
                raise

            except (groq.AuthenticationError, groq.PermissionDeniedError) as exc:
                latency_ms = (time.perf_counter() - start_time) * 1000
                self._log_usage(
                    model=model,
                    latency_ms=latency_ms,
                    success=False,
                    error_type=type(exc).__name__,
                )
                raise AIConfigurationError() from None

            except groq.RateLimitError as exc:
                latency_ms = (time.perf_counter() - start_time) * 1000
                self._log_usage(
                    model=model,
                    latency_ms=latency_ms,
                    success=False,
                    error_type=type(exc).__name__,
                )
                raise RateLimitExceededError(
                    "AI provider rate limit exceeded. Please try again shortly."
                ) from None

            except groq.APITimeoutError as exc:
                latency_ms = (time.perf_counter() - start_time) * 1000
                self._log_usage(
                    model=model,
                    latency_ms=latency_ms,
                    success=False,
                    error_type=type(exc).__name__,
                )
                raise GatewayTimeoutError() from None

            except Exception as exc:
                if self._is_retryable_exception(exc) and attempt < max_attempts:
                    await asyncio.sleep(self._retry_backoff_seconds * attempt)
                    continue

                latency_ms = (time.perf_counter() - start_time) * 1000
                self._log_usage(
                    model=model,
                    latency_ms=latency_ms,
                    success=False,
                    error_type=type(exc).__name__,
                )

                if isinstance(
                    exc, (groq.APIConnectionError, groq.InternalServerError)
                ) or (isinstance(exc, groq.APIStatusError) and exc.status_code >= 500):
                    raise ServiceUnavailableError(
                        "The AI provider is temporarily unavailable. Please try again later."
                    ) from None

                if isinstance(
                    exc,
                    (
                        groq.BadRequestError,
                        groq.UnprocessableEntityError,
                        groq.APIResponseValidationError,
                        groq.APIStatusError,
                    ),
                ):
                    raise BadGatewayError(
                        "The AI service could not produce a valid response."
                    ) from None

                raise InternalServerError() from None

        raise ServiceUnavailableError(
            "The AI provider is temporarily unavailable. Please try again later."
        )


@lru_cache
def get_groq_service() -> GroqService:
    """Return a shared GroqService instance for application reuse."""
    return GroqService(settings=get_settings())
