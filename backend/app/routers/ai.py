from fastapi import APIRouter, Depends, Header, Request

from app.models import User
from app.schemas.ai import ArchitectureAnalysis, ArchitectureAnalysisRequest
from app.security import get_optional_current_user
from app.services.ai_provider import analyze_architecture
from app.services.ai_rate_limit import AIAnalysisRateLimiter

router = APIRouter(prefix="/api/ai", tags=["AI analysis"])
analysis_rate_limiter = AIAnalysisRateLimiter()


@router.post("/analyze", response_model=ArchitectureAnalysis)
async def analyze(
    request: ArchitectureAnalysisRequest,
    http_request: Request,
    authorization: str | None = Header(default=None),
    user: User | None = Depends(get_optional_current_user),
) -> ArchitectureAnalysis:
    client_host = http_request.client.host if http_request.client else "unknown"
    rate_limit_key = f"user:{user.id}" if user else f"ip:{client_host}"
    analysis_rate_limiter.check(rate_limit_key)
    api_key = None
    if authorization:
        scheme, separator, credentials = authorization.partition(" ")
        if separator and scheme.lower() == "bearer":
            api_key = credentials.strip()
    return await analyze_architecture(request, api_key)
