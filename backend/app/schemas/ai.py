from pydantic import BaseModel
from typing import List, Optional

class OllamaStatus(BaseModel):
    is_connected: bool
    base_url: str
    active_model: str
    available_models: List[str] = []
    message: Optional[str] = None

class ModelConfigRequest(BaseModel):
    model: str
    base_url: Optional[str] = None
