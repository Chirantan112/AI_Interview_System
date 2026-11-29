from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime

class CompanyBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    logo_url: Optional[str] = None
    color: Optional[str] = "#3B82F6"

class CompanyOut(CompanyBase):
    id: int
    created_at: datetime
    total_questions: int = 0
    solved_questions: int = 0
    easy_count: int = 0
    medium_count: int = 0
    hard_count: int = 0

    class Config:
        from_attributes = True

class CompanySummary(BaseModel):
    company: CompanyOut
    topic_distribution: dict
    difficulty_distribution: dict
    frequently_asked: List[Any] = []

class DSAQuestionSimpleCompany(BaseModel):
    id: int
    name: str
    slug: str
    frequency_weight: float = 50.0

class DSAQuestionBase(BaseModel):
    title: str
    slug: str
    description: str
    difficulty: str  # Easy, Medium, Hard
    topic: str
    constraints: Optional[str] = None
    examples: Optional[str] = None
    expected_approach: Optional[str] = None
    solution: Optional[str] = None
    time_complexity: Optional[str] = None
    space_complexity: Optional[str] = None
    source_type: str = "dataset"
    source_url: Optional[str] = None
    tags: Optional[str] = None
    interview_frequency: float = 50.0

class DSAQuestionOut(DSAQuestionBase):
    id: int
    created_at: datetime
    updated_at: datetime
    companies: List[DSAQuestionSimpleCompany] = []
    status: str = "unsolved"  # 'unsolved', 'attempted', 'solved'
    is_bookmarked: bool = False
    attempts_count: int = 0
    user_notes: Optional[str] = None
    user_code: Optional[str] = None

    class Config:
        from_attributes = True

class DSAQuestionDetailOut(DSAQuestionOut):
    pass

class DSAQuestionListResponse(BaseModel):
    questions: List[DSAQuestionOut]
    total: int
    page: int
    page_size: int
    total_pages: int
    stats: dict

class DSAProgressUpdate(BaseModel):
    status: str = Field(..., description="'unsolved', 'attempted', or 'solved'")
    user_notes: Optional[str] = None
    user_code: Optional[str] = None

class DSABookmarkToggle(BaseModel):
    bookmarked: bool

class DSAGenerateRequest(BaseModel):
    company_name: str
    topic: str
    difficulty: str = "Medium"
    experience_level: Optional[str] = "Entry/Mid-level"
    focus_area: Optional[str] = None

class DSAHintRequest(BaseModel):
    question_id: int
    hint_level: int = Field(1, description="1: Conceptual nudge, 2: Data structure suggestion, 3: Algorithmic walkthrough")
    candidate_thoughts: Optional[str] = None

class DSAHintResponse(BaseModel):
    question_id: int
    hint_level: int
    title: str
    hint: str
    key_takeaway: str

class DSAAnalyzeRequest(BaseModel):
    question_id: int
    code_or_approach: str
    language: Optional[str] = "python"

class DSAAnalyzeResponse(BaseModel):
    question_id: int
    is_optimal: bool
    estimated_time_complexity: str
    estimated_space_complexity: str
    correctness_feedback: str
    edge_cases_identified: List[str]
    optimization_suggestions: List[str]
    refined_code_or_approach: Optional[str] = None

class DSAImportStats(BaseModel):
    imported_questions: int
    company_mappings: int
    errors: List[str] = []
    summary: dict = {}
