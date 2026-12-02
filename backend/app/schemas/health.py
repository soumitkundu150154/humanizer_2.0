from pydantic import BaseModel, ConfigDict, Field


class HealthResponse(BaseModel):
    """Schema for the health check endpoint response."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "status": "healthy",
                "application": "Humanly AI",
            }
        }
    )

    status: str = Field(..., description="Service health state.")
    application: str = Field(..., description="Application display name.")


class ApiStatusResponse(BaseModel):
    """Schema describing backend and Groq API key/connectivity status."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "backend_status": "healthy",
                "application": "Humanly AI",
                "api_configured": True,
                "api_connected": True,
                "provider": "Groq",
                "model": "openai/gpt-oss-120b",
                "error_code": None,
                "error_message": None,
                "checked_at": "2026-12-02T12:00:00Z",
            }
        }
    )

    backend_status: str = Field(..., description="FastAPI server health state.")
    application: str = Field(..., description="Application display name.")
    api_configured: bool = Field(
        ..., description="Whether GROQ_API_KEY is present in backend configuration."
    )
    api_connected: bool = Field(
        ..., description="Whether live Groq API authentication and model access succeeded."
    )
    provider: str = Field(default="Groq", description="Configured AI provider name.")
    model: str = Field(..., description="Configured Groq model identifier.")
    error_code: str | None = Field(
        default=None,
        description="Machine-readable diagnostic code when API check fails.",
    )
    error_message: str | None = Field(
        default=None,
        description="Safe, user-facing explanation of the API error when not connected.",
    )
    checked_at: str = Field(..., description="UTC ISO-8601 timestamp of the check.")
