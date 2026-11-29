import datetime
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class TopicItem(BaseModel):
    topic: str
    category: str
    priority: str # High, Medium, Low
    rationale: str

class PreparationRoadmapOut(BaseModel):
    id: int
    user_id: int
    resume_analysis_id: Optional[int] = None
    target_role: str
    skill_gaps: List[str]
    recommended_topics: List[TopicItem]
    action_plan: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class GenerateRoadmapRequest(BaseModel):
    resume_id: Optional[int] = None
    target_role: Optional[str] = None
