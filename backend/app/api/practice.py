import datetime
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.question import Question
from app.models.practice import PracticeSession, Answer
from app.schemas.practice import (
    PracticeStartRequest, PracticeSubmitAnswerRequest,
    AIEvaluationResult, AnswerOut, PracticeSessionOut
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/practice", tags=["Practice Mode"])

@router.post("/start", response_model=PracticeSessionOut)
async def start_practice_session(
    req: PracticeStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Start an interactive practice session and prepare questions."""
    session = PracticeSession(
        user_id=current_user.id,
        job_role=req.job_role,
        interview_type=req.interview_type,
        difficulty=req.difficulty,
        total_questions=req.question_count,
        is_completed=False,
        started_at=datetime.datetime.utcnow()
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    # Check if there are existing uncompleted questions matching this criteria
    existing_questions = db.query(Question).filter(
        Question.user_id == current_user.id,
        Question.job_role == req.job_role,
        Question.difficulty == req.difficulty
    ).limit(req.question_count).all()

    # If fewer than requested, generate new questions using Ollama
    needed = req.question_count - len(existing_questions)
    if needed > 0:
        try:
            category = "Technical fundamentals" if req.interview_type == "Technical" else ("HR questions" if req.interview_type == "HR" else "Scenario-based questions")
            generated = await ai_service.generate_interview_questions(
                job_role=req.job_role,
                category=category,
                difficulty=req.difficulty,
                count=needed,
                specific_topic=req.topic
            )
            for gq in generated:
                new_q = Question(
                    user_id=current_user.id,
                    job_role=req.job_role,
                    category=gq.category,
                    topic=gq.topic,
                    difficulty=gq.difficulty,
                    question_text=gq.question_text,
                    key_concepts=", ".join(gq.key_concepts) if gq.key_concepts else None,
                    is_completed=False
                )
                db.add(new_q)
            db.commit()
        except Exception as e:
            # If Ollama fails, we can proceed with whatever existing questions we have, or raise
            if not existing_questions:
                raise e

    return PracticeSessionOut(
        id=session.id,
        user_id=session.user_id,
        job_role=session.job_role,
        interview_type=session.interview_type,
        difficulty=session.difficulty,
        started_at=session.started_at,
        completed_at=session.completed_at,
        total_questions=session.total_questions,
        is_completed=session.is_completed,
        answers=[]
    )

@router.post("/answer", response_model=AnswerOut)
async def submit_and_evaluate_answer(
    req: PracticeSubmitAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Submit candidate's answer for real-time Ollama AI evaluation."""
    question = db.query(Question).filter(
        Question.id == req.question_id,
        Question.user_id == current_user.id
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    if not req.user_answer.strip():
        raise HTTPException(status_code=400, detail="Answer cannot be blank")

    # A submitted answer must belong to an active session owned by this user.
    if req.session_id is None:
        raise HTTPException(status_code=400, detail="A practice session is required")

    session = db.query(PracticeSession).filter(
        PracticeSession.id == req.session_id,
        PracticeSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Practice session not found")

    if session.is_completed:
        raise HTTPException(status_code=400, detail="This practice session is already completed")

    if question.job_role != session.job_role or question.difficulty != session.difficulty:
        raise HTTPException(status_code=400, detail="Question does not match this practice session")

    already_answered = db.query(Answer).filter(
        Answer.session_id == session.id,
        Answer.question_id == question.id,
        Answer.user_id == current_user.id
    ).first()
    if already_answered:
        raise HTTPException(status_code=409, detail="This question has already been answered in this session")

    # Evaluate answer using Ollama AI service
    evaluation: AIEvaluationResult = await ai_service.evaluate_interview_answer(
        question_text=question.question_text,
        job_role=question.job_role,
        difficulty=question.difficulty,
        user_answer=req.user_answer,
        key_concepts=question.key_concepts
    )

    # Persist answer and AI evaluation
    answer = Answer(
        session_id=req.session_id,
        question_id=question.id,
        user_id=current_user.id,
        user_answer=req.user_answer,
        overall_score=evaluation.overall_score,
        technical_accuracy=evaluation.technical_accuracy,
        relevance=evaluation.relevance,
        completeness=evaluation.completeness,
        clarity=evaluation.clarity,
        feedback=evaluation.feedback,
        missing_concepts=json.dumps(evaluation.missing_concepts),
        mistakes=json.dumps(evaluation.mistakes),
        suggestions=json.dumps(evaluation.suggestions),
        improved_answer=evaluation.improved_answer
    )
    db.add(answer)

    # Mark question as completed
    question.is_completed = True
    db.commit()
    db.refresh(answer)

    return AnswerOut(
        id=answer.id,
        session_id=answer.session_id,
        question_id=answer.question_id,
        user_answer=answer.user_answer,
        overall_score=answer.overall_score,
        technical_accuracy=answer.technical_accuracy,
        relevance=answer.relevance,
        completeness=answer.completeness,
        clarity=answer.clarity,
        feedback=answer.feedback,
        missing_concepts=answer.missing_concepts,
        mistakes=answer.mistakes,
        suggestions=answer.suggestions,
        improved_answer=answer.improved_answer,
        created_at=answer.created_at
    )

@router.get("/history", response_model=List[PracticeSessionOut])
def get_practice_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sessions = db.query(PracticeSession).filter(
        PracticeSession.user_id == current_user.id
    ).order_by(PracticeSession.started_at.desc()).all()

    result = []
    for s in sessions:
        # Calculate average score for session
        avg_score = db.query(func.avg(Answer.overall_score)).filter(Answer.session_id == s.id).scalar()
        ans_list = db.query(Answer).filter(Answer.session_id == s.id).all()
        out = PracticeSessionOut(
            id=s.id,
            user_id=s.user_id,
            job_role=s.job_role,
            interview_type=s.interview_type,
            difficulty=s.difficulty,
            started_at=s.started_at,
            completed_at=s.completed_at,
            total_questions=s.total_questions,
            is_completed=s.is_completed,
            average_score=round(avg_score, 1) if avg_score is not None else None,
            answers=[AnswerOut.model_validate(a) for a in ans_list]
        )
        result.append(out)

    return result

@router.get("/{id}", response_model=PracticeSessionOut)
def get_practice_session_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = db.query(PracticeSession).filter(
        PracticeSession.id == id,
        PracticeSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Practice session not found")

    avg_score = db.query(func.avg(Answer.overall_score)).filter(Answer.session_id == session.id).scalar()
    answers = db.query(Answer).filter(Answer.session_id == session.id).all()

    return PracticeSessionOut(
        id=session.id,
        user_id=session.user_id,
        job_role=session.job_role,
        interview_type=session.interview_type,
        difficulty=session.difficulty,
        started_at=session.started_at,
        completed_at=session.completed_at,
        total_questions=session.total_questions,
        is_completed=session.is_completed,
        average_score=round(avg_score, 1) if avg_score is not None else None,
        answers=[AnswerOut.model_validate(a) for a in answers]
    )

@router.post("/{id}/complete")
def complete_practice_session(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = db.query(PracticeSession).filter(
        PracticeSession.id == id,
        PracticeSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Practice session not found")

    session.is_completed = True
    session.completed_at = datetime.datetime.utcnow()
    db.commit()
    return {"message": "Session marked as complete", "completed_at": session.completed_at}
