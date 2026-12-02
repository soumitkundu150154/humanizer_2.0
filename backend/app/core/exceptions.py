import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("humanly_ai.exceptions")

HTTP_STATUS_ERROR_CODES: dict[int, str] = {
    status.HTTP_400_BAD_REQUEST: "bad_request",
    status.HTTP_404_NOT_FOUND: "not_found",
    status.HTTP_422_UNPROCESSABLE_CONTENT: "validation_error",
    status.HTTP_429_TOO_MANY_REQUESTS: "rate_limit_exceeded",
    status.HTTP_500_INTERNAL_SERVER_ERROR: "internal_server_error",
    status.HTTP_502_BAD_GATEWAY: "bad_gateway",
    status.HTTP_503_SERVICE_UNAVAILABLE: "service_unavailable",
    status.HTTP_504_GATEWAY_TIMEOUT: "gateway_timeout",
}


class AppException(Exception):
    """Base application exception producing standardized JSON error responses."""

    def __init__(
        self,
        *,
        status_code: int,
        error_code: str,
        message: str,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.error_code = error_code
        self.message = message
        self.details = details


class BadRequestError(AppException):
    """Raised when a client request is malformed or semantically invalid."""

    def __init__(
        self,
        message: str = "Invalid request.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="bad_request",
            message=message,
            details=details,
        )


class NotFoundError(AppException):
    """Raised when a requested resource cannot be found."""

    def __init__(
        self,
        message: str = "Requested resource was not found.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            error_code="not_found",
            message=message,
            details=details,
        )


class RateLimitExceededError(AppException):
    """Raised when a client exceeds allowed request rate limits."""

    def __init__(
        self,
        message: str = "Too many requests. Please try again later.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            error_code="rate_limit_exceeded",
            message=message,
            details=details,
        )


class BadGatewayError(AppException):
    """Raised when the upstream AI provider returns an invalid or empty response."""

    def __init__(
        self,
        message: str = "Received an invalid response from the AI service.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            error_code="bad_gateway",
            message=message,
            details=details,
        )


class ServiceUnavailableError(AppException):
    """Raised when a required downstream service is temporarily unavailable."""

    def __init__(
        self,
        message: str = "Service is currently unavailable.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            error_code="service_unavailable",
            message=message,
            details=details,
        )


class AIServiceNotConfiguredError(ServiceUnavailableError):
    """Raised when the AI humanization engine has not been configured yet."""

    def __init__(
        self,
        message: str = (
            "The AI humanization engine is not configured. "
            "Set GROQ_API_KEY in the backend environment to enable humanization."
        ),
        details: Any = None,
    ) -> None:
        super().__init__(message=message, details=details)


class AIConfigurationError(AppException):
    """Raised when AI provider credentials or configuration are invalid."""

    def __init__(
        self,
        message: str = (
            "The AI service could not be authenticated due to a server configuration issue."
        ),
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            error_code="ai_configuration_error",
            message=message,
            details=details,
        )


class GatewayTimeoutError(AppException):
    """Raised when the upstream AI provider request times out."""

    def __init__(
        self,
        message: str = "The AI service request timed out. Please try again.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            error_code="gateway_timeout",
            message=message,
            details=details,
        )


class InternalServerError(AppException):
    """Raised for unexpected internal failures without leaking details."""

    def __init__(
        self,
        message: str = "An unexpected internal server error occurred.",
        details: Any = None,
    ) -> None:
        super().__init__(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            error_code="internal_server_error",
            message=message,
            details=details,
        )


def build_error_payload(
    *,
    code: str,
    message: str,
    status_code: int,
    details: Any = None,
) -> dict[str, Any]:
    """Build a standardized JSON error response payload."""
    return {
        "success": False,
        "error": {
            "code": code,
            "message": message,
            "status_code": status_code,
            "details": details,
        },
    }


def register_exception_handlers(app: FastAPI) -> None:
    """Register global JSON exception handlers on the FastAPI application."""

    @app.exception_handler(AppException)
    async def app_exception_handler(
        request: Request, exc: AppException
    ) -> JSONResponse:
        logger.warning(
            "Application error (%s %s) status=%s code=%s",
            request.method,
            request.url.path,
            exc.status_code,
            exc.error_code,
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=build_error_payload(
                code=exc.error_code,
                message=exc.message,
                status_code=exc.status_code,
                details=exc.details,
            ),
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        error_code = HTTP_STATUS_ERROR_CODES.get(exc.status_code, "http_error")
        message = exc.detail if isinstance(exc.detail, str) else "HTTP request error."
        details = None if isinstance(exc.detail, str) else exc.detail
        logger.warning(
            "HTTP error (%s %s) status=%s code=%s",
            request.method,
            request.url.path,
            exc.status_code,
            error_code,
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=build_error_payload(
                code=error_code,
                message=message,
                status_code=exc.status_code,
                details=details,
            ),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = [
            {
                "field": ".".join(str(part) for part in err.get("loc", [])),
                "message": str(err.get("msg", "Invalid value.")),
                "type": str(err.get("type", "validation_error")),
            }
            for err in exc.errors()
        ]
        logger.info(
            "Validation error (%s %s) count=%d",
            request.method,
            request.url.path,
            len(sanitized_errors),
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content=build_error_payload(
                code="validation_error",
                message="Request validation failed.",
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                details=sanitized_errors,
            ),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.error(
            "Unhandled server error on %s %s: %s",
            request.method,
            request.url.path,
            type(exc).__name__,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=build_error_payload(
                code="internal_server_error",
                message="An unexpected internal server error occurred.",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            ),
        )
