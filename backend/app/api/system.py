from fastapi import APIRouter, Depends
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.ai import OllamaStatus, ModelConfigRequest
from app.services.ai_service import ai_service
from app.core.config import settings

router = APIRouter(prefix="/system", tags=["System & AI Status"])

@router.get("/status", response_model=OllamaStatus)
async def check_ai_status(current_user: User = Depends(get_current_user)):
    """Check Ollama connectivity and installed models."""
    health = await ai_service.check_health()
    return OllamaStatus(
        is_connected=health["is_connected"],
        base_url=health["base_url"],
        active_model=health["active_model"],
        available_models=health["available_models"],
        message=health["message"]
    )

@router.post("/model", response_model=OllamaStatus)
async def update_ai_model(
    req: ModelConfigRequest,
    current_user: User = Depends(get_current_user)
):
    """Dynamically adjust model or base URL for inference."""
    if req.model:
        ai_service.model = req.model.strip()
    if req.base_url:
        ai_service.base_url = req.base_url.strip().rstrip("/")

    health = await ai_service.check_health()
    return OllamaStatus(
        is_connected=health["is_connected"],
        base_url=health["base_url"],
        active_model=health["active_model"],
        available_models=health["available_models"],
        message=health["message"]
    )
