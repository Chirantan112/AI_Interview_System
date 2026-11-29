import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Float
from sqlalchemy.orm import relationship
from app.core.database import Base

class PracticeSession(Base):
    __tablename__ = "practice_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role = Column(String(100), nullable=False)
    interview_type = Column(String(50), nullable=False) # Technical, HR, Behavioral, Mixed
    difficulty = Column(String(50), nullable=False) # Easy, Medium, Hard
    started_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)
    total_questions = Column(Integer, default=0, nullable=False)
    is_completed = Column(Boolean, default=False, nullable=False)

    user = relationship("User", back_populates="practice_sessions")
    answers = relationship("Answer", back_populates="session", cascade="all, delete-orphan")

class Answer(Base):
    __tablename__ = "answers"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("practice_sessions.id", ondelete="CASCADE"), nullable=True, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    user_answer = Column(Text, nullable=False)
    
    # Detailed AI Evaluation
    overall_score = Column(Float, nullable=False) # 0 to 10
    technical_accuracy = Column(Float, nullable=False) # 0 to 10
    relevance = Column(Float, nullable=False) # 0 to 10
    completeness = Column(Float, nullable=False) # 0 to 10
    clarity = Column(Float, nullable=False) # 0 to 10
    
    feedback = Column(Text, nullable=False)
    missing_concepts = Column(Text, nullable=True) # JSON / list
    mistakes = Column(Text, nullable=True) # JSON / list
    suggestions = Column(Text, nullable=True) # JSON / list
    improved_answer = Column(Text, nullable=False)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    session = relationship("PracticeSession", back_populates="answers")
    question = relationship("Question", back_populates="answers")
    user = relationship("User", back_populates="answers")
