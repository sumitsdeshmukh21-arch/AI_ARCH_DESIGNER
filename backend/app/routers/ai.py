from fastapi import APIRouter, Depends, Header

from app.models import User
from app.schemas.ai import ArchitectureAnalysis, ArchitectureAnalysisRequest
from app.security import get_current_user
from app.services.ai_provider import analyze_architecture
from app.services.ai_rate_limit import AIAnalysisRateLimiter

router = APIRouter(prefix="/api/ai", tags=["AI analysis"])
analysis_rate_limiter = AIAnalysisRateLimiter()


@router.post("/analyze", response_model=ArchitectureAnalysis)
async def analyze(
    request: ArchitectureAnalysisRequest,
    authorization: str | None = Header(default=None),
    _user: User = Depends(get_current_user),
) -> ArchitectureAnalysis:
    analysis_rate_limiter.check(_user.id)
    api_key = None
    if authorization:
        scheme, separator, credentials = authorization.partition(" ")
        if separator and scheme.lower() == "bearer":
            api_key = credentials.strip()
    return await analyze_architecture(request, api_key)
