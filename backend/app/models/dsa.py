from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    logo_url = Column(String(500), nullable=True)
    color = Column(String(50), default="#3B82F6")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    questions = relationship("DSAQuestionCompany", back_populates="company", cascade="all, delete-orphan")


class DSAQuestion(Base):
    __tablename__ = "dsa_questions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    slug = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=False)
    difficulty = Column(String(20), nullable=False, index=True)  # Easy, Medium, Hard
    topic = Column(String(100), nullable=False, index=True)  # One of 25 standard DSA topics
    constraints = Column(Text, nullable=True)
    examples = Column(Text, nullable=True)  # Stored as JSON string
    expected_approach = Column(Text, nullable=True)
    solution = Column(Text, nullable=True)
    time_complexity = Column(String(50), nullable=True)
    space_complexity = Column(String(50), nullable=True)
    source_type = Column(String(50), default="dataset", index=True)  # 'dataset', 'ai_generated', 'community'
    source_url = Column(String(500), nullable=True)
    tags = Column(String(500), nullable=True)  # Comma-separated or JSON string
    interview_frequency = Column(Float, default=50.0)  # Frequency percentage (0-100%)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    companies = relationship("DSAQuestionCompany", back_populates="question", cascade="all, delete-orphan")
    progress_entries = relationship("DSAQuestionProgress", back_populates="question", cascade="all, delete-orphan")
    bookmarks = relationship("DSAQuestionBookmark", back_populates="question", cascade="all, delete-orphan")
    source_info = relationship("DSAQuestionSource", back_populates="question", uselist=False, cascade="all, delete-orphan")


class DSAQuestionCompany(Base):
    __tablename__ = "dsa_question_companies"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("dsa_questions.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    frequency_weight = Column(Float, default=50.0)
    source_reference = Column(String(255), nullable=True)  # e.g. "LeetCode Company Tag", "Recent Interview 2024"
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    question = relationship("DSAQuestion", back_populates="companies")
    company = relationship("Company", back_populates="questions")


class DSAQuestionProgress(Base):
    __tablename__ = "dsa_question_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("dsa_questions.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(20), default="unsolved", index=True)  # 'unsolved', 'attempted', 'solved'
    attempts_count = Column(Integer, default=0)
    user_notes = Column(Text, nullable=True)
    user_code = Column(Text, nullable=True)
    last_attempted_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    # Relationships
    question = relationship("DSAQuestion", back_populates="progress_entries")


class DSAQuestionBookmark(Base):
    __tablename__ = "dsa_question_bookmarks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("dsa_questions.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    question = relationship("DSAQuestion", back_populates="bookmarks")


class DSAQuestionSource(Base):
    __tablename__ = "dsa_question_sources"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("dsa_questions.id", ondelete="CASCADE"), nullable=False, index=True)
    repository_name = Column(String(255), nullable=False)
    repository_url = Column(String(500), nullable=True)
    license = Column(String(100), default="MIT/Open Access")
    attribution = Column(Text, nullable=True)
    imported_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    question = relationship("DSAQuestion", back_populates="source_info")
