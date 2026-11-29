import os
import sys

# Ensure backend root on python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.resume import Resume, ResumeAnalysis
from app.models.voice import VoiceInterview, VoiceTranscript
from app.models.roadmap import PreparationRoadmap
from app.services.resume_service import resume_service

def test_resume_and_ats():
    sample_resume = """
Alex Developer
Email: alex.developer@example.com | Phone: (555) 123-4567 | github.com/alexdev
Full Stack Software Engineer with 4 years of experience building web applications.

SKILLS:
Python, FastAPI, TypeScript, React, PostgreSQL, Docker, Redis, Git, Microservices

WORK EXPERIENCE:
Senior Software Engineer - Tech Solutions (2022 - Present)
- Designed and maintained scalable RESTful microservices with FastAPI and PostgreSQL.
- Optimized query execution plans reducing endpoint latency by 30%.
- Deployed containerized applications to AWS using Docker and CI/CD pipelines.

EDUCATION:
Bachelor of Technology in Computer Science, State University (GPA: 3.8/4.0)
"""
    parsed = resume_service._extract_sections(sample_resume)
    assert parsed["email"] == "alex.developer@example.com"
    assert "Python" in parsed["skills"]
    assert "Fastapi" in parsed["skills"] or "FASTAPI" in parsed["skills"] or "FastAPI" in [s.capitalize() for s in parsed["skills"]]
    print("✓ Section extraction test passed!")

    # Check database models
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == "demo@interviewprep.ai").first()
        assert user is not None, "Demo user should exist"
        print(f"✓ Found demo user ID: {user.id}")

        # Check existing and new tables
        from sqlalchemy import inspect
        tables = inspect(engine).get_table_names()
        for expected in ["resumes", "resume_analyses", "voice_interviews", "voice_transcripts", "preparation_roadmaps"]:
            assert expected in tables, f"Table {expected} missing"
        print(f"✓ All new database tables present: {tables}")

    finally:
        db.close()

if __name__ == "__main__":
    test_resume_and_ats()
    print("\nAll automated verification checks passed successfully!")
