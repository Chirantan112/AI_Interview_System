import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    job_role = Column(String(100), default="Full Stack Developer", nullable=False)
    experience_level = Column(String(50), default="Intermediate", nullable=False) # Beginner, Intermediate, Advanced
    preferred_difficulty = Column(String(50), default="Medium", nullable=False) # Easy, Medium, Hard
    interview_type = Column(String(50), default="Mixed", nullable=False) # Technical, HR, Behavioral, Mixed
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="preference")
