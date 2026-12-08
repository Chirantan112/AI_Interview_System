from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.question import Question
from app.models.bookmark import Bookmark
from app.schemas.question import QuestionOut

router = APIRouter(prefix="/bookmarks", tags=["Bookmarks"])

class BookmarkCreate(BaseModel):
    question_id: int

@router.post("", status_code=status.HTTP_201_CREATED)
def add_bookmark(
    req: BookmarkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    question = db.query(Question).filter(
        Question.id == req.question_id,
        Question.user_id == current_user.id
    ).first()
    if not question:
        # Do not reveal whether another user's question exists.
        raise HTTPException(status_code=404, detail="Question not found")

    existing = db.query(Bookmark).filter(
        Bookmark.user_id == current_user.id,
        Bookmark.question_id == req.question_id
    ).first()

    if existing:
        return {"message": "Already bookmarked", "id": existing.id}

    bm = Bookmark(user_id=current_user.id, question_id=req.question_id)
    db.add(bm)
    db.commit()
    return {"message": "Question bookmarked successfully"}

@router.delete("/{question_id}", status_code=status.HTTP_200_OK)
def remove_bookmark(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bm = db.query(Bookmark).filter(
        Bookmark.user_id == current_user.id,
        Bookmark.question_id == question_id
    ).first()
    if not bm:
        raise HTTPException(status_code=404, detail="Bookmark not found")

    db.delete(bm)
    db.commit()
    return {"message": "Bookmark removed"}

@router.get("", response_model=List[QuestionOut])
def get_user_bookmarks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bookmarks = db.query(Bookmark).filter(Bookmark.user_id == current_user.id).all()
    q_ids = [b.question_id for b in bookmarks]

    questions = db.query(Question).filter(Question.id.in_(q_ids)).all()
    return [
        QuestionOut(
            id=q.id,
            user_id=q.user_id,
            job_role=q.job_role,
            category=q.category,
            topic=q.topic,
            difficulty=q.difficulty,
            question_text=q.question_text,
            key_concepts=q.key_concepts,
            is_completed=q.is_completed,
            is_bookmarked=True,
            created_at=q.created_at
        )
        for q in questions
    ]
