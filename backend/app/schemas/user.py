import datetime
from pydantic import BaseModel, EmailStr
from typing import Optional

class UserPreferenceBase(BaseModel):
    job_role: str = "Full Stack Developer"
    experience_level: str = "Intermediate" # Beginner, Intermediate, Advanced
    preferred_difficulty: str = "Medium" # Easy, Medium, Hard
    interview_type: str = "Mixed" # Technical, HR, Behavioral, Mixed

class UserPreferenceCreate(UserPreferenceBase):
    pass

class UserPreferenceUpdate(BaseModel):
    job_role: Optional[str] = None
    experience_level: Optional[str] = None
    preferred_difficulty: Optional[str] = None
    interview_type: Optional[str] = None

class UserPreferenceOut(UserPreferenceBase):
    id: int
    user_id: int
    updated_at: datetime.datetime

    class Config:
        from_attributes = True

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime.datetime
    preference: Optional[UserPreferenceOut] = None

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    name: Optional[str] = None
    password: Optional[str] = None
