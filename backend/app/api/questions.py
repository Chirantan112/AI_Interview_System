import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.question import Question
from app.models.bookmark import Bookmark
from app.schemas.question import (
    QuestionCreate, QuestionOut, QuestionGenerateRequest, QuestionGenerateResponse, GeneratedQuestionItem
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/questions", tags=["Questions"])

@router.post("/generate", response_model=QuestionGenerateResponse)
async def generate_questions(
    req: QuestionGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Use Ollama AI to generate interview questions tailored to user configuration."""
    questions = await ai_service.generate_interview_questions(
        job_role=req.job_role,
        category=req.category,
        difficulty=req.difficulty,
        count=req.count,
        specific_topic=req.specific_topic
    )
    return QuestionGenerateResponse(job_role=req.job_role, questions=questions)

@router.post("", response_model=QuestionOut, status_code=status.HTTP_201_CREATED)
def create_or_save_question(
    req: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Save a question into the user's question bank."""
    question = Question(
        user_id=current_user.id,
        job_role=req.job_role,
        category=req.category,
        topic=req.topic,
        difficulty=req.difficulty,
        question_text=req.question_text,
        key_concepts=req.key_concepts,
        is_completed=False
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question

@router.get("", response_model=List[QuestionOut])
def get_questions(
    role: Optional[str] = None,
    category: Optional[str] = None,
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    search: Optional[str] = None,
    completed: Optional[bool] = None,
    bookmarked_only: Optional[bool] = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Question).filter(Question.user_id == current_user.id)

    if role:
        query = query.filter(Question.job_role.ilike(f"%{role}%"))
    if category:
        query = query.filter(Question.category.ilike(f"%{category}%"))
    if topic:
        query = query.filter(Question.topic.ilike(f"%{topic}%"))
    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    if completed is not None:
        query = query.filter(Question.is_completed == completed)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Question.question_text.ilike(search_pattern),
                Question.topic.ilike(search_pattern),
                Question.category.ilike(search_pattern)
            )
        )

    questions = query.order_by(Question.created_at.desc()).all()

    # Get bookmarks for user
    user_bookmarks = {
        b.question_id for b in db.query(Bookmark).filter(Bookmark.user_id == current_user.id).all()
    }

    result = []
    for q in questions:
        is_bm = q.id in user_bookmarks
        if bookmarked_only and not is_bm:
            continue
        out = QuestionOut(
            id=q.id,
            user_id=q.user_id,
            job_role=q.job_role,
            category=q.category,
            topic=q.topic,
            difficulty=q.difficulty,
            question_text=q.question_text,
            key_concepts=q.key_concepts,
            is_completed=q.is_completed,
            is_bookmarked=is_bm,
            created_at=q.created_at
        )
        result.append(out)

    return result

@router.get("/{id}", response_model=QuestionOut)
def get_question_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Question).filter(Question.id == id, Question.user_id == current_user.id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    is_bm = db.query(Bookmark).filter(
        Bookmark.user_id == current_user.id,
        Bookmark.question_id == q.id
    ).first() is not None

    return QuestionOut(
        id=q.id,
        user_id=q.user_id,
        job_role=q.job_role,
        category=q.category,
        topic=q.topic,
        difficulty=q.difficulty,
        question_text=q.question_text,
        key_concepts=q.key_concepts,
        is_completed=q.is_completed,
        is_bookmarked=is_bm,
        created_at=q.created_at
    )

@router.put("/{id}/complete", response_model=QuestionOut)
def toggle_question_complete(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Question).filter(Question.id == id, Question.user_id == current_user.id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    q.is_completed = not q.is_completed
    db.commit()
    db.refresh(q)

    is_bm = db.query(Bookmark).filter(
        Bookmark.user_id == current_user.id,
        Bookmark.question_id == q.id
    ).first() is not None

    return QuestionOut(
        id=q.id,
        user_id=q.user_id,
        job_role=q.job_role,
        category=q.category,
        topic=q.topic,
        difficulty=q.difficulty,
        question_text=q.question_text,
        key_concepts=q.key_concepts,
        is_completed=q.is_completed,
        is_bookmarked=is_bm,
        created_at=q.created_at
    )

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Question).filter(Question.id == id, Question.user_id == current_user.id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    db.delete(q)
    db.commit()
    return None
