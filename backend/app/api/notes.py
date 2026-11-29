import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.note import Note
from app.schemas.note import (
    NoteCreate, NoteUpdate, NoteOut, NoteGenerateRequest, NoteActionRequest
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/notes", tags=["Study Notes"])

@router.post("", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(
    req: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = Note(
        user_id=current_user.id,
        title=req.title,
        content=req.content,
        category=req.category,
        tags=req.tags or "",
        is_pinned=req.is_pinned,
        is_favorite=req.is_favorite
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note

@router.get("", response_model=List[NoteOut])
def get_notes(
    category: Optional[str] = None,
    tag: Optional[str] = None,
    search: Optional[str] = None,
    is_pinned: Optional[bool] = None,
    is_favorite: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Note).filter(Note.user_id == current_user.id)

    if category and category != "All":
        query = query.filter(Note.category == category)
    if is_pinned is not None:
        query = query.filter(Note.is_pinned == is_pinned)
    if is_favorite is not None:
        query = query.filter(Note.is_favorite == is_favorite)
    if tag:
        query = query.filter(Note.tags.ilike(f"%{tag}%"))
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Note.title.ilike(search_pattern),
                Note.content.ilike(search_pattern),
                Note.tags.ilike(search_pattern)
            )
        )

    # Order pinned first, then newest updated
    notes = query.order_by(Note.is_pinned.desc(), Note.updated_at.desc()).all()
    return notes

@router.get("/{id}", response_model=NoteOut)
def get_note(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(Note.id == id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note

@router.put("/{id}", response_model=NoteOut)
def update_note(
    id: int,
    req: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(Note.id == id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    if req.title is not None:
        note.title = req.title
    if req.content is not None:
        note.content = req.content
    if req.category is not None:
        note.category = req.category
    if req.tags is not None:
        note.tags = req.tags
    if req.is_pinned is not None:
        note.is_pinned = req.is_pinned
    if req.is_favorite is not None:
        note.is_favorite = req.is_favorite

    note.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(note)
    return note

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(Note.id == id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    db.delete(note)
    db.commit()
    return None

@router.post("/generate", response_model=NoteOut)
async def generate_study_notes_ai(
    req: NoteGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Use Ollama AI to generate comprehensive study notes on a topic."""
    ai_data = await ai_service.generate_study_notes(
        topic=req.topic,
        category=req.category or "General",
        depth=req.depth or "comprehensive"
    )
    
    note = Note(
        user_id=current_user.id,
        title=ai_data["title"],
        content=ai_data["content"],
        category=ai_data["category"],
        tags=ai_data["tags"],
        is_pinned=False,
        is_favorite=False
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note

@router.post("/action")
async def process_note_action_ai(
    req: NoteActionRequest,
    current_user: User = Depends(get_current_user)
):
    """Perform AI actions on notes: summarize, explain concept, bullet points, questions, revision summary."""
    res = await ai_service.process_note_action(
        action=req.action,
        content=req.content,
        context=req.context
    )
    return res
