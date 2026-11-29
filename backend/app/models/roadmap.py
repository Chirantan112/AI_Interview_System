import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class PreparationRoadmap(Base):
    __tablename__ = "preparation_roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_analysis_id = Column(Integer, ForeignKey("resume_analyses.id", ondelete="SET NULL"), nullable=True)
    target_role = Column(String(100), nullable=False)
    skill_gaps = Column(Text, nullable=False) # JSON list
    recommended_topics = Column(Text, nullable=False) # JSON list of {topic, category, priority, rationale}
    action_plan = Column(Text, nullable=False) # Full structured markdown roadmap with milestones
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="roadmaps")
    resume_analysis = relationship("ResumeAnalysis")
