import datetime
from pydantic import BaseModel, Field
from typing import List, Optional

class PracticeStartRequest(BaseModel):
    job_role: str
    interview_type: str = "Technical" # Technical, HR, Behavioral, Mixed
    difficulty: str = "Medium" # Easy, Medium, Hard
    topic: Optional[str] = None
    question_count: int = 5

class PracticeSubmitAnswerRequest(BaseModel):
    session_id: Optional[int] = None
    question_id: int
    user_answer: str

class AIEvaluationResult(BaseModel):
    overall_score: float = Field(..., ge=0, le=10)
    technical_accuracy: float = Field(..., ge=0, le=10)
    relevance: float = Field(..., ge=0, le=10)
    completeness: float = Field(..., ge=0, le=10)
    clarity: float = Field(..., ge=0, le=10)
    feedback: str
    missing_concepts: List[str] = []
    mistakes: List[str] = []
    suggestions: List[str] = []
    improved_answer: str

class AnswerOut(BaseModel):
    id: int
    session_id: Optional[int]
    question_id: int
    user_answer: str
    overall_score: float
    technical_accuracy: float
    relevance: float
    completeness: float
    clarity: float
    feedback: str
    missing_concepts: Optional[str]
    mistakes: Optional[str]
    suggestions: Optional[str]
    improved_answer: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class PracticeSessionOut(BaseModel):
    id: int
    user_id: int
    job_role: str
    interview_type: str
    difficulty: str
    started_at: datetime.datetime
    completed_at: Optional[datetime.datetime]
    total_questions: int
    is_completed: bool
    average_score: Optional[float] = None
    answers: List[AnswerOut] = []

    class Config:
        from_attributes = True
