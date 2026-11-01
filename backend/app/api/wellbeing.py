from typing import List, Optional
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, WellbeingRecord, UserGameProfile
from app.schemas.schemas import WellbeingCreate, WellbeingResponse, WellbeingTrendPoint
from app.api.deps import get_current_user
from app.ai.scheduler import evaluate_wellbeing
from app.services.gamification_service import award_xp, increment_quest_progress, get_or_create_game_profile

router = APIRouter(prefix="/wellbeing", tags=["Wellbeing Monitor"])

@router.post("", response_model=WellbeingResponse, status_code=status.HTTP_201_CREATED)
def submit_wellbeing(
    wellbeing_in: WellbeingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    checkin_date = wellbeing_in.target_date or date.today()

    # Calculate factor and state
    temp_record = WellbeingRecord(
        sleep_hours=wellbeing_in.sleep_hours,
        stress_level=wellbeing_in.stress_level,
        energy_level=wellbeing_in.energy_level
    )
    state, factor, _ = evaluate_wellbeing(temp_record)

    # Check if a record already exists for this date, update or create
    record = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id,
        WellbeingRecord.date == checkin_date
    ).first()

    is_new = False
    if record:
        record.sleep_hours = wellbeing_in.sleep_hours
        record.stress_level = wellbeing_in.stress_level
        record.energy_level = wellbeing_in.energy_level
        record.mood = wellbeing_in.mood or "calm"
        record.notes = wellbeing_in.notes
        record.wellbeing_factor = factor
        record.wellbeing_state = state
    else:
        is_new = True
        record = WellbeingRecord(
            user_id=current_user.id,
            date=checkin_date,
            sleep_hours=wellbeing_in.sleep_hours,
            stress_level=wellbeing_in.stress_level,
            energy_level=wellbeing_in.energy_level,
            mood=wellbeing_in.mood or "calm",
            notes=wellbeing_in.notes,
            wellbeing_factor=factor,
            wellbeing_state=state
        )
        db.add(record)

    # Update avatar state in game profile
    game_profile = get_or_create_game_profile(db, current_user.id)
    game_profile.avatar_state = state

    db.commit()
    db.refresh(record)

    # Award XP for wellbeing check-in (only if new or once per day)
    if is_new or checkin_date == date.today():
        award_xp(db, current_user.id, 25, "wellbeing_checkin", "Daily Wellbeing Check-in")
        increment_quest_progress(db, current_user.id, "wellbeing", 1)

    return record

@router.get("/today", response_model=Optional[WellbeingResponse])
def get_today_wellbeing(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()
    record = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id,
        WellbeingRecord.date == today
    ).first()
    return record

@router.get("/history", response_model=List[WellbeingResponse])
def get_wellbeing_history(
    limit: int = 14,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    records = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id
    ).order_by(WellbeingRecord.date.desc()).limit(limit).all()
    # Return chronologically ascending for charts
    return list(reversed(records))
