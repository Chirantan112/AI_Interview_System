import datetime
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class VoiceStartRequest(BaseModel):
    job_role: str
    target_company: Optional[str] = None
    interview_category: str = "Technical" # Technical, HR, Behavioral, DSA, System Design, Mixed
    difficulty: str = "Medium" # Easy, Medium, Hard
    duration_minutes: int = 15
    language: str = "en-IN" # en-IN, hi-IN, kn-IN

class VoiceTurnRequest(BaseModel):
    candidate_speech: str
    question_index: int = 0

class VoiceTurnResponse(BaseModel):
    interviewer_question: str
    is_followup: bool = False
    question_index: int
    interviewer_feedback: Optional[str] = None

class VoiceTranscriptOut(BaseModel):
    id: int
    speaker: str
    message: str
    question_index: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class VoiceEvaluationOut(BaseModel):
    overall_score: float = Field(..., ge=0, le=10)
    criteria_scores: Dict[str, float] # technical_correctness, relevance, clarity, communication, answer_structure, problem_solving
    strengths: List[str]
    weaknesses: List[str]
    actionable_tips: List[str]
    sample_improvements: List[Dict[str, str]]

class VoiceInterviewOut(BaseModel):
    id: int
    user_id: int
    job_role: str
    target_company: Optional[str] = None
    interview_category: str
    difficulty: str
    duration_minutes: int
    language: str
    is_completed: bool
    overall_score: Optional[float] = None
    evaluation_summary: Optional[Dict[str, Any]] = None
    started_at: datetime.datetime
    completed_at: Optional[datetime.datetime] = None
    transcripts: List[VoiceTranscriptOut] = []

    class Config:
        from_attributes = True
