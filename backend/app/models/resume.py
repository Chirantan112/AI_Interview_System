import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from app.core.database import Base

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(10), nullable=False) # 'pdf' | 'docx'
    file_size = Column(Integer, nullable=False)
    raw_text = Column(Text, nullable=False)
    parsed_data = Column(Text, nullable=False) # JSON: contact, education, skills, experience, projects, certifications
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="resumes")
    analyses = relationship("ResumeAnalysis", back_populates="resume", cascade="all, delete-orphan", order_by="desc(ResumeAnalysis.created_at)")

class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    target_role = Column(String(100), nullable=False)
    target_company = Column(String(100), nullable=True)
    job_description = Column(Text, nullable=False)
    
    overall_score = Column(Float, nullable=False) # 0 to 100
    category_scores = Column(Text, nullable=False) # JSON: skills(30%), keywords(25%), experience(20%), education(10%), formatting(15%)
    
    matched_keywords = Column(Text, nullable=False) # JSON list
    missing_keywords = Column(Text, nullable=False) # JSON list
    strengths = Column(Text, nullable=False) # JSON list
    weaknesses = Column(Text, nullable=False) # JSON list
    recommendations = Column(Text, nullable=False) # JSON list
    improved_bullets = Column(Text, nullable=False) # JSON list of {original, improved, rationale}
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    resume = relationship("Resume", back_populates="analyses")
    user = relationship("User", back_populates="resume_analyses")
