import datetime
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class ActivityDay(BaseModel):
    date: str
    count: int

class TopicPerformance(BaseModel):
    topic: str
    category: str
    attempted: int
    avg_score: float

class DifficultyPerformance(BaseModel):
    difficulty: str
    attempted: int
    avg_score: float

class Recommendation(BaseModel):
    area: str
    priority: str # "High" | "Medium" | "Low"
    reason: str
    action_plan: str

class DashboardStats(BaseModel):
    selected_role: str
    experience_level: str
    total_practiced: int
    questions_completed: int
    average_score: float
    total_notes: int
    completion_percentage: float
    recent_sessions: List[Dict[str, Any]]
    recent_notes: List[Dict[str, Any]]
    weekly_activity: List[ActivityDay]
    recommended_areas: List[Recommendation]

class ProgressOverview(BaseModel):
    total_attempted: int
    total_completed: int
    average_score: float
    sessions_completed: int
    total_notes: int
    score_trend: List[Dict[str, Any]]
    topic_performance: List[TopicPerformance]
    difficulty_performance: List[DifficultyPerformance]
    activity_history: List[ActivityDay]
    ai_recommendations: List[Recommendation]
