from datetime import date
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, WellbeingRecord, StudentProfile
from app.api.deps import get_current_user
from app.services.demo_seeder import seed_demo_data
from app.services.gamification_service import get_or_create_game_profile
from app.ai.scheduler import evaluate_wellbeing

router = APIRouter(prefix="/demo", tags=["Demo & Scenarios"])

@router.post("/reset")
def reset_demonstration_data(db: Session = Depends(get_db)):
    """Safe demo reset mechanism to refresh Rahul's full profile, subjects, and tasks."""
    user = seed_demo_data(db, force_reset=True)
    return {
        "success": True,
        "message": "Demo data for Rahul successfully reset with 5 core subjects and realistic assignments.",
        "user_email": user.email
    }

@router.post("/scenario/strained")
def apply_strained_scenario(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Applies the official demonstration scenario:
    Sleep: 5.0 hours | Stress: 8/10 | Energy: 3/10 | Available study time: 3.0 hours
    Shows capacity reduction to 60% and urgent priority triage.
    """
    today = date.today()
    record = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id,
        WellbeingRecord.date == today
    ).first()

    state, factor, rationale = evaluate_wellbeing(WellbeingRecord(sleep_hours=5.0, stress_level=8, energy_level=3))

    if not record:
        record = WellbeingRecord(
            user_id=current_user.id,
            date=today,
            sleep_hours=5.0,
            stress_level=8,
            energy_level=3,
            mood="anxious",
            wellbeing_factor=factor,
            wellbeing_state=state,
            notes="Demonstration Scenario: Strained student state (Sleep: 5h, Stress: 8/10, Energy: 3/10)."
        )
        db.add(record)
    else:
        record.sleep_hours = 5.0
        record.stress_level = 8
        record.energy_level = 3
        record.mood = "anxious"
        record.wellbeing_factor = factor
        record.wellbeing_state = state
        record.notes = "Demonstration Scenario: Strained student state."

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if profile:
        profile.daily_free_hours = 3.0

    game = get_or_create_game_profile(db, current_user.id)
    game.avatar_state = state

    db.commit()
    return {
        "success": True,
        "state": state,
        "factor": factor,
        "available_hours": 3.0,
        "effective_capacity_hours": round(3.0 * factor, 2),
        "message": "Strained scenario applied! Study capacity reduced by 40% to prevent burnout."
    }

@router.post("/scenario/energised")
def apply_energised_scenario(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()
    record = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id,
        WellbeingRecord.date == today
    ).first()

    state, factor, rationale = evaluate_wellbeing(WellbeingRecord(sleep_hours=8.5, stress_level=2, energy_level=9))

    if not record:
        record = WellbeingRecord(
            user_id=current_user.id,
            date=today,
            sleep_hours=8.5,
            stress_level=2,
            energy_level=9,
            mood="energized",
            wellbeing_factor=factor,
            wellbeing_state=state,
            notes="Demonstration Scenario: Energised student state."
        )
        db.add(record)
    else:
        record.sleep_hours = 8.5
        record.stress_level = 2
        record.energy_level = 9
        record.mood = "energized"
        record.wellbeing_factor = factor
        record.wellbeing_state = state

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if profile:
        profile.daily_free_hours = 4.0

    game = get_or_create_game_profile(db, current_user.id)
    game.avatar_state = state

    db.commit()
    return {
        "success": True,
        "state": state,
        "factor": factor,
        "available_hours": 4.0,
        "effective_capacity_hours": round(4.0 * factor, 2),
        "message": "Energised scenario applied! Maximum focus capacity activated."
    }

@router.post("/scenario/balanced")
def apply_balanced_scenario(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()
    record = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id,
        WellbeingRecord.date == today
    ).first()

    state, factor, rationale = evaluate_wellbeing(WellbeingRecord(sleep_hours=7.2, stress_level=4, energy_level=7))

    if not record:
        record = WellbeingRecord(
            user_id=current_user.id,
            date=today,
            sleep_hours=7.2,
            stress_level=4,
            energy_level=7,
            mood="calm",
            wellbeing_factor=factor,
            wellbeing_state=state,
            notes="Demonstration Scenario: Balanced student state."
        )
        db.add(record)
    else:
        record.sleep_hours = 7.2
        record.stress_level = 4
        record.energy_level = 7
        record.mood = "calm"
        record.wellbeing_factor = factor
        record.wellbeing_state = state

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if profile:
        profile.daily_free_hours = 4.0

    game = get_or_create_game_profile(db, current_user.id)
    game.avatar_state = state

    db.commit()
    return {
        "success": True,
        "state": state,
        "factor": factor,
        "available_hours": 4.0,
        "effective_capacity_hours": round(4.0 * factor, 2),
        "message": "Balanced scenario applied! Steady study pacing enabled."
    }
