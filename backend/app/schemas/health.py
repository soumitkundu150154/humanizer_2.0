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
