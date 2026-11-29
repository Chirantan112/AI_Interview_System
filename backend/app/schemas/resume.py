import datetime
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class CategoryScores(BaseModel):
    skills_score: float = Field(..., ge=0, le=100)
    keywords_score: float = Field(..., ge=0, le=100)
    experience_score: float = Field(..., ge=0, le=100)
    education_score: float = Field(..., ge=0, le=100)
    formatting_score: float = Field(..., ge=0, le=100)

class ImprovedBullet(BaseModel):
    original: str
    improved: str
    rationale: str

class ResumeAnalyzeRequest(BaseModel):
    target_role: str
    target_company: Optional[str] = None
    job_description: str
    weights: Optional[Dict[str, float]] = None # {"skills": 0.30, "keywords": 0.25, "experience": 0.20, "education": 0.10, "formatting": 0.15}

class ResumeAnalysisOut(BaseModel):
    id: int
    resume_id: int
    user_id: int
    target_role: str
    target_company: Optional[str] = None
    job_description: str
    overall_score: float
    category_scores: Dict[str, Any]
    matched_keywords: List[str]
    missing_keywords: List[str]
    strengths: List[str]
    weaknesses: List[str]
    recommendations: List[str]
    improved_bullets: List[ImprovedBullet]
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class ResumeOut(BaseModel):
    id: int
    user_id: int
    filename: str
    file_type: str
    file_size: int
    parsed_data: Dict[str, Any]
    created_at: datetime.datetime
    latest_analysis: Optional[ResumeAnalysisOut] = None

    class Config:
        from_attributes = True
