from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.core.security import get_password_hash
from app.models.user import User
from app.models.preference import UserPreference
from app.schemas.user import UserOut, UserPreferenceOut, UserPreferenceUpdate, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/preference", response_model=UserPreferenceOut)
def get_user_preference(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return pref

@router.put("/preference", response_model=UserPreferenceOut)
def update_user_preference(
    req: UserPreferenceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)

    if req.job_role is not None:
        pref.job_role = req.job_role
    if req.experience_level is not None:
        pref.experience_level = req.experience_level
    if req.preferred_difficulty is not None:
        pref.preferred_difficulty = req.preferred_difficulty
    if req.interview_type is not None:
        pref.interview_type = req.interview_type

    db.commit()
    db.refresh(pref)
    return pref

@router.put("/profile", response_model=UserOut)
def update_user_profile(
    req: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if req.name is not None and req.name.strip():
        current_user.name = req.name.strip()
    if req.password is not None and len(req.password) >= 6:
        current_user.password_hash = get_password_hash(req.password)

    db.commit()
    db.refresh(current_user)
    return current_user
