import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role = Column(String(100), nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    topic = Column(String(150), nullable=False)
    difficulty = Column(String(50), nullable=False, index=True) # Easy, Medium, Hard
    question_text = Column(Text, nullable=False)
    key_concepts = Column(Text, nullable=True) # Stored as JSON or delimited string
    is_completed = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="questions")
    answers = relationship("Answer", back_populates="question", cascade="all, delete-orphan")
    bookmarks = relationship("Bookmark", back_populates="question", cascade="all, delete-orphan")
