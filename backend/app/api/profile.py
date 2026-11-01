from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, StudentProfile
from app.schemas.schemas import ProfileUpdate, ProfileResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/profile", tags=["Profile"])

@router.get("", response_model=ProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    return {
        "id": profile.id,
        "user_id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "college": profile.college or "Engineering Institute",
        "course": profile.course or "B.Tech Computer Science",
        "academic_year": profile.academic_year or "Third Year",
        "semester": profile.semester or "Semester 6",
        "daily_free_hours": profile.daily_free_hours or 4.0,
        "learning_preferences": profile.learning_preferences or "Visual, spaced practice",
        "academic_goals": profile.academic_goals or "Maintain strong GPA and healthy balance"
    }

@router.put("", response_model=ProfileResponse)
def update_profile(
    profile_in: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)

    update_data = profile_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        if val is not None:
            setattr(profile, field, val)

    db.commit()
    db.refresh(profile)

    return {
        "id": profile.id,
        "user_id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "college": profile.college or "Engineering Institute",
        "course": profile.course or "B.Tech Computer Science",
        "academic_year": profile.academic_year or "Third Year",
        "semester": profile.semester or "Semester 6",
        "daily_free_hours": profile.daily_free_hours or 4.0,
        "learning_preferences": profile.learning_preferences or "",
        "academic_goals": profile.academic_goals or ""
    }
