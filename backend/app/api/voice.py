import datetime
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.voice import VoiceInterview, VoiceTranscript
from app.schemas.voice import (
    VoiceStartRequest, VoiceTurnRequest, VoiceTurnResponse,
    VoiceTranscriptOut, VoiceEvaluationOut, VoiceInterviewOut
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/voice", tags=["Voice Mock Interview"])

def _serialize_voice_session(interview: VoiceInterview) -> VoiceInterviewOut:
    return VoiceInterviewOut(
        id=interview.id,
        user_id=interview.user_id,
        job_role=interview.job_role,
        target_company=interview.target_company,
        interview_category=interview.interview_category,
        difficulty=interview.difficulty,
        duration_minutes=interview.duration_minutes,
        language=interview.language,
        is_completed=interview.is_completed,
        overall_score=interview.overall_score,
        evaluation_summary=json.loads(interview.evaluation_summary) if interview.evaluation_summary else None,
        started_at=interview.started_at,
        completed_at=interview.completed_at,
        transcripts=[VoiceTranscriptOut.model_validate(t) for t in interview.transcripts]
    )

@router.post("/start", response_model=VoiceInterviewOut, status_code=status.HTTP_201_CREATED)
async def start_voice_interview(
    req: VoiceStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Start voice interview session and synthesize opening question."""
    interview = VoiceInterview(
        user_id=current_user.id,
        job_role=req.job_role,
        target_company=req.target_company,
        interview_category=req.interview_category,
        difficulty=req.difficulty,
        duration_minutes=req.duration_minutes,
        language=req.language,
        is_completed=False,
        started_at=datetime.datetime.utcnow()
    )
    db.add(interview)
    db.flush()

    # Generate initial question from AI
    opening_q = await ai_service.generate_opening_question(
        job_role=req.job_role,
        category=req.interview_category,
        difficulty=req.difficulty,
        company=req.target_company,
        language=req.language
    )

    # Record opening question as first transcript
    transcript = VoiceTranscript(
        interview_id=interview.id,
        speaker="interviewer",
        message=opening_q,
        question_index=1
    )
    db.add(transcript)
    db.commit()
    db.refresh(interview)

    return _serialize_voice_session(interview)

@router.post("/{id}/turn", response_model=VoiceTurnResponse)
async def process_voice_turn(
    id: int,
    req: VoiceTurnRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Process candidate's spoken response, record transcript, and return next conversational question."""
    interview = db.query(VoiceInterview).filter(
        VoiceInterview.id == id,
        VoiceInterview.user_id == current_user.id
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Voice interview session not found")

    if interview.is_completed:
        raise HTTPException(status_code=400, detail="This interview session is already completed.")

    if not req.candidate_speech.strip():
        raise HTTPException(status_code=400, detail="Candidate response cannot be blank.")

    # 1. Record candidate transcript
    cand_transcript = VoiceTranscript(
        interview_id=interview.id,
        speaker="candidate",
        message=req.candidate_speech.strip(),
        question_index=req.question_index
    )
    db.add(cand_transcript)
    db.flush()

    # 2. Get past transcripts to feed conversation context
    history = [
        {"speaker": t.speaker, "message": t.message}
        for t in interview.transcripts
    ]

    # 3. Ask Ollama for next turn
    next_turn = await ai_service.generate_voice_interview_turn(
        job_role=interview.job_role,
        category=interview.interview_category,
        difficulty=interview.difficulty,
        history=history,
        current_answer=req.candidate_speech.strip(),
        language=interview.language
    )

    # 4. Record interviewer transcript
    next_q_index = req.question_index + 1 if not next_turn.get("is_followup") else req.question_index
    interviewer_transcript = VoiceTranscript(
        interview_id=interview.id,
        speaker="interviewer",
        message=next_turn["interviewer_question"],
        question_index=next_q_index
    )
    db.add(interviewer_transcript)
    db.commit()

    return VoiceTurnResponse(
        interviewer_question=next_turn["interviewer_question"],
        is_followup=next_turn["is_followup"],
        question_index=next_q_index,
        interviewer_feedback=next_turn.get("quick_feedback")
    )

@router.post("/{id}/complete", response_model=VoiceInterviewOut)
async def complete_voice_interview(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Conclude voice interview, run comprehensive AI evaluation over full transcript."""
    interview = db.query(VoiceInterview).filter(
        VoiceInterview.id == id,
        VoiceInterview.user_id == current_user.id
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Voice interview session not found")

    transcripts_data = [
        {"speaker": t.speaker, "message": t.message}
        for t in interview.transcripts
    ]

    # Run comprehensive evaluation
    evaluation = await ai_service.evaluate_voice_interview(
        job_role=interview.job_role,
        category=interview.interview_category,
        difficulty=interview.difficulty,
        transcripts=transcripts_data
    )

    interview.is_completed = True
    interview.completed_at = datetime.datetime.utcnow()
    interview.overall_score = evaluation["overall_score"]
    interview.evaluation_summary = json.dumps(evaluation)
    db.commit()
    db.refresh(interview)

    return _serialize_voice_session(interview)

@router.get("/history", response_model=List[VoiceInterviewOut])
def get_voice_interview_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve user's voice interview sessions."""
    sessions = db.query(VoiceInterview).filter(
        VoiceInterview.user_id == current_user.id
    ).order_by(VoiceInterview.started_at.desc()).all()
    return [_serialize_voice_session(s) for s in sessions]

@router.get("/{id}", response_model=VoiceInterviewOut)
def get_voice_interview_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    interview = db.query(VoiceInterview).filter(
        VoiceInterview.id == id,
        VoiceInterview.user_id == current_user.id
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Voice interview not found")
    return _serialize_voice_session(interview)
