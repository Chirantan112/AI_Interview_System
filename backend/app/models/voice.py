import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Float
from sqlalchemy.orm import relationship
from app.core.database import Base

class VoiceInterview(Base):
    __tablename__ = "voice_interviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role = Column(String(100), nullable=False)
    target_company = Column(String(100), nullable=True)
    interview_category = Column(String(50), nullable=False) # Technical, HR, Behavioral, DSA, System Design, Mixed
    difficulty = Column(String(50), nullable=False) # Easy, Medium, Hard
    duration_minutes = Column(Integer, default=15, nullable=False)
    language = Column(String(20), default="en-IN", nullable=False)
    is_completed = Column(Boolean, default=False, nullable=False)
    
    overall_score = Column(Float, nullable=True) # 0 to 10
    evaluation_summary = Column(Text, nullable=True) # JSON: category scores, strengths, weaknesses, roadmap
    
    started_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="voice_interviews")
    transcripts = relationship("VoiceTranscript", back_populates="interview", cascade="all, delete-orphan", order_by="VoiceTranscript.created_at")

class VoiceTranscript(Base):
    __tablename__ = "voice_transcripts"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("voice_interviews.id", ondelete="CASCADE"), nullable=False, index=True)
    speaker = Column(String(20), nullable=False) # 'interviewer' | 'candidate'
    message = Column(Text, nullable=False)
    question_index = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    interview = relationship("VoiceInterview", back_populates="transcripts")
