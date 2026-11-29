import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.preference import UserPreference
from app.models.resume import ResumeAnalysis
from app.models.voice import VoiceInterview
from app.models.practice import Answer
from app.models.roadmap import PreparationRoadmap
from app.schemas.roadmap import PreparationRoadmapOut, GenerateRoadmapRequest, TopicItem
from app.services.ai_service import ai_service

router = APIRouter(prefix="/roadmap", tags=["Preparation Roadmap"])

def _serialize_roadmap(r: PreparationRoadmap) -> PreparationRoadmapOut:
    return PreparationRoadmapOut(
        id=r.id,
        user_id=r.user_id,
        resume_analysis_id=r.resume_analysis_id,
        target_role=r.target_role,
        skill_gaps=json.loads(r.skill_gaps),
        recommended_topics=[TopicItem(**t) for t in json.loads(r.recommended_topics)],
        action_plan=r.action_plan,
        created_at=r.created_at
    )

@router.get("", response_model=PreparationRoadmapOut)
def get_latest_roadmap(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve candidate's active preparation roadmap."""
    roadmap = db.query(PreparationRoadmap).filter(
        PreparationRoadmap.user_id == current_user.id
    ).order_by(PreparationRoadmap.created_at.desc()).first()

    if not roadmap:
        raise HTTPException(status_code=404, detail="No preparation roadmap generated yet.")
    return _serialize_roadmap(roadmap)

@router.post("/generate", response_model=PreparationRoadmapOut, status_code=status.HTTP_201_CREATED)
async def generate_unified_roadmap(
    req: GenerateRoadmapRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generate integrated preparation roadmap connecting resume gaps, voice interview weaknesses, and practice scores."""
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    target_role = req.target_role or (pref.job_role if pref else "Full Stack Developer")

    # 1. Gather missing skills from latest resume analysis
    skill_gaps = []
    latest_analysis = None
    if req.resume_id:
        latest_analysis = db.query(ResumeAnalysis).filter(
            ResumeAnalysis.resume_id == req.resume_id,
            ResumeAnalysis.user_id == current_user.id
        ).order_by(ResumeAnalysis.created_at.desc()).first()
    else:
        latest_analysis = db.query(ResumeAnalysis).filter(
            ResumeAnalysis.user_id == current_user.id
        ).order_by(ResumeAnalysis.created_at.desc()).first()

    if latest_analysis:
        try:
            skill_gaps = json.loads(latest_analysis.missing_keywords)[:8]
        except Exception:
            pass

    # 2. Gather voice interview weaknesses
    voice_weaknesses = []
    recent_voice = db.query(VoiceInterview).filter(
        VoiceInterview.user_id == current_user.id,
        VoiceInterview.is_completed == True
    ).order_by(VoiceInterview.started_at.desc()).first()

    if recent_voice and recent_voice.evaluation_summary:
        try:
            eval_data = json.loads(recent_voice.evaluation_summary)
            voice_weaknesses = eval_data.get("weaknesses", [])[:5]
        except Exception:
            pass

    # 3. Gather recent practice scores
    recent_answers = db.query(Answer).filter(
        Answer.user_id == current_user.id
    ).order_by(Answer.created_at.desc()).limit(5).all()
    recent_scores = [round(a.overall_score, 1) for a in recent_answers]

    # Generate unified roadmap via Ollama
    roadmap_data = await ai_service.generate_unified_roadmap(
        target_role=target_role,
        skill_gaps=skill_gaps,
        voice_weaknesses=voice_weaknesses,
        recent_scores=recent_scores
    )

    roadmap = PreparationRoadmap(
        user_id=current_user.id,
        resume_analysis_id=latest_analysis.id if latest_analysis else None,
        target_role=target_role,
        skill_gaps=json.dumps(skill_gaps),
        recommended_topics=json.dumps(roadmap_data["recommended_topics"]),
        action_plan=roadmap_data["action_plan"]
    )
    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)

    return _serialize_roadmap(roadmap)
