import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.resume import Resume, ResumeAnalysis
from app.schemas.resume import (
    ResumeOut, ResumeAnalyzeRequest, ResumeAnalysisOut, ImprovedBullet
)
from app.services.resume_service import resume_service

router = APIRouter(prefix="/resumes", tags=["Resume Analyzer & ATS"])

MAX_FILE_SIZE = 10 * 1024 * 1024 # 10MB

def _serialize_analysis(analysis: ResumeAnalysis) -> ResumeAnalysisOut:
    return ResumeAnalysisOut(
        id=analysis.id,
        resume_id=analysis.resume_id,
        user_id=analysis.user_id,
        target_role=analysis.target_role,
        target_company=analysis.target_company,
        job_description=analysis.job_description,
        overall_score=analysis.overall_score,
        category_scores=json.loads(analysis.category_scores),
        matched_keywords=json.loads(analysis.matched_keywords),
        missing_keywords=json.loads(analysis.missing_keywords),
        strengths=json.loads(analysis.strengths),
        weaknesses=json.loads(analysis.weaknesses),
        recommendations=json.loads(analysis.recommendations),
        improved_bullets=[ImprovedBullet(**b) for b in json.loads(analysis.improved_bullets)],
        created_at=analysis.created_at
    )

def _serialize_resume(resume: Resume) -> ResumeOut:
    latest = resume.analyses[0] if resume.analyses else None
    return ResumeOut(
        id=resume.id,
        user_id=resume.user_id,
        filename=resume.filename,
        file_type=resume.file_type,
        file_size=resume.file_size,
        parsed_data=json.loads(resume.parsed_data),
        created_at=resume.created_at,
        latest_analysis=_serialize_analysis(latest) if latest else None
    )

@router.post("/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Upload PDF or DOCX resume, parse sections, and store in database."""
    filename = file.filename or "resume.pdf"
    ext = filename.lower().split(".")[-1]
    if ext not in ["pdf", "docx", "doc"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file extension. Only PDF (.pdf) and Word (.docx) documents are supported."
        )

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds maximum allowed 10MB limit.")

    raw_text, parsed_data = resume_service.parse_document(content, filename)

    resume = Resume(
        user_id=current_user.id,
        filename=filename,
        file_type="pdf" if ext == "pdf" else "docx",
        file_size=len(content),
        raw_text=raw_text,
        parsed_data=json.dumps(parsed_data)
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return _serialize_resume(resume)

@router.post("/{id}/analyze", response_model=ResumeAnalysisOut)
async def analyze_resume(
    id: int,
    req: ResumeAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Run transparent ATS compatibility evaluation against target role and job description."""
    resume = db.query(Resume).filter(Resume.id == id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    if len(req.job_description.strip()) < 30:
        raise HTTPException(status_code=400, detail="Job description must be at least 30 characters.")

    parsed_data = json.loads(resume.parsed_data)

    analysis_data = await resume_service.analyze_ats_compatibility(
        raw_text=resume.raw_text,
        parsed_data=parsed_data,
        target_role=req.target_role,
        job_description=req.job_description,
        target_company=req.target_company,
        custom_weights=req.weights
    )

    analysis = ResumeAnalysis(
        resume_id=resume.id,
        user_id=current_user.id,
        target_role=req.target_role,
        target_company=req.target_company,
        job_description=req.job_description,
        overall_score=analysis_data["overall_score"],
        category_scores=json.dumps(analysis_data["category_scores"]),
        matched_keywords=json.dumps(analysis_data["matched_keywords"]),
        missing_keywords=json.dumps(analysis_data["missing_keywords"]),
        strengths=json.dumps(analysis_data["strengths"]),
        weaknesses=json.dumps(analysis_data["weaknesses"]),
        recommendations=json.dumps(analysis_data["recommendations"]),
        improved_bullets=json.dumps(analysis_data["improved_bullets"])
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return _serialize_analysis(analysis)

@router.get("", response_model=List[ResumeOut])
def get_user_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all uploaded resumes with their latest ATS analysis."""
    resumes = db.query(Resume).filter(
        Resume.user_id == current_user.id
    ).order_by(Resume.created_at.desc()).all()
    return [_serialize_resume(r) for r in resumes]

@router.get("/{id}", response_model=ResumeOut)
def get_single_resume(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return _serialize_resume(resume)

@router.get("/{id}/analyses", response_model=List[ResumeAnalysisOut])
def get_resume_analyses(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all past analyses for this resume to compare across different job descriptions or revisions."""
    resume = db.query(Resume).filter(Resume.id == id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    analyses = db.query(ResumeAnalysis).filter(
        ResumeAnalysis.resume_id == resume.id
    ).order_by(ResumeAnalysis.created_at.desc()).all()

    return [_serialize_analysis(a) for a in analyses]

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    db.delete(resume)
    db.commit()
    return None
