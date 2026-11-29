import datetime
from pydantic import BaseModel
from typing import List, Optional

class NoteBase(BaseModel):
    title: str
    content: str
    category: str = "General"
    tags: Optional[str] = ""
    is_pinned: bool = False
    is_favorite: bool = False

class NoteCreate(NoteBase):
    pass

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    is_pinned: Optional[bool] = None
    is_favorite: Optional[bool] = None

class NoteOut(NoteBase):
    id: int
    user_id: int
    created_at: datetime.datetime
    updated_at: datetime.datetime

    class Config:
        from_attributes = True

class NoteGenerateRequest(BaseModel):
    topic: str
    category: Optional[str] = "General"
    depth: Optional[str] = "comprehensive" # brief, comprehensive, cheat-sheet

class NoteActionRequest(BaseModel):
    action: str # "summarize" | "explain" | "bullet_points" | "generate_questions" | "revision_summary"
    content: str
    context: Optional[str] = None
