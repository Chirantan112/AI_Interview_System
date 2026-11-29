import datetime
from pydantic import BaseModel
from typing import List, Optional

class QuestionBase(BaseModel):
    job_role: str
    category: str
    topic: str
    difficulty: str
    question_text: str
    key_concepts: Optional[str] = None

class QuestionCreate(QuestionBase):
    pass

class QuestionOut(QuestionBase):
    id: int
    user_id: int
    is_completed: bool
    is_bookmarked: Optional[bool] = False
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class QuestionGenerateRequest(BaseModel):
    job_role: str
    category: str
    difficulty: str = "Medium"
    count: int = 3
    specific_topic: Optional[str] = None

class GeneratedQuestionItem(BaseModel):
    question_text: str
    category: str
    topic: str
    difficulty: str
    key_concepts: List[str]

class QuestionGenerateResponse(BaseModel):
    job_role: str
    questions: List[GeneratedQuestionItem]
