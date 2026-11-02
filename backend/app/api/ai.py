from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, StudentProfile, Task, WellbeingRecord, StudySchedule, ScheduleItem, StudySession
from app.schemas.schemas import (
    ScheduleResponse, ScheduleItemResponse, ScheduleGenerateRequest, 
    KNNRecommendationResponse
)
from app.api.deps import get_current_user
from app.ai.scheduler import generate_smart_schedule
from app.ai.knn_recommender import knn_recommender

router = APIRouter(prefix="/ai", tags=["AI Engine"])

def _format_schedule_response(schedule: StudySchedule, items: list[ScheduleItem]) -> dict:
    item_responses = []
    for item in items:
        subj_name = item.task.subject.name if (item.task and item.task.subject) else None
        subj_color = item.task.subject.color if (item.task and item.task.subject) else None
        priority = item.task.calculated_priority if item.task else None
        due_date = str(item.task.due_date) if (item.task and item.task.due_date) else None
        item_responses.append({
            "id": item.id,
            "task_id": item.task_id,
            "title": item.title,
            "subject_name": subj_name,
            "subject_color": subj_color,
            "priority": priority,
            "due_date": due_date,
            "start_time": item.start_time,
            "end_time": item.end_time,
            "duration_minutes": item.duration_minutes,
            "is_break": item.is_break,
            "reason": item.reason,
            "is_completed": item.is_completed
        })

    return {
        "id": schedule.id,
        "user_id": schedule.user_id,
        "generated_date": schedule.generated_date,
        "target_date": schedule.target_date,
        "wellbeing_state": schedule.wellbeing_state,
        "wellbeing_factor": schedule.wellbeing_factor,
        "total_study_minutes": schedule.total_study_minutes,
        "total_break_minutes": schedule.total_break_minutes,
        "rationale": schedule.rationale,
        "status": schedule.status,
        "items": item_responses
    }

@router.get("/active-schedule", response_model=Optional[ScheduleResponse])
def get_active_schedule(
    target_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_date = target_date or date.today()
    schedule = db.query(StudySchedule).filter(
        StudySchedule.user_id == current_user.id,
        StudySchedule.target_date == check_date,
        StudySchedule.status != "archived"
    ).order_by(StudySchedule.created_at.desc()).first()

    if not schedule:
        return None

    items = db.query(ScheduleItem).filter(ScheduleItem.schedule_id == schedule.id).order_by(ScheduleItem.id.asc()).all()
    return _format_schedule_response(schedule, items)

@router.post("/generate-schedule", response_model=ScheduleResponse)
def generate_schedule(
    req: ScheduleGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    target_date = req.target_date or date.today()

    # Check if active schedule exists and regeneration not forced
    if not req.force_regenerate:
        existing = db.query(StudySchedule).filter(
            StudySchedule.user_id == current_user.id,
            StudySchedule.target_date == target_date,
            StudySchedule.status == "active"
        ).order_by(StudySchedule.created_at.desc()).first()
        if existing:
            items = db.query(ScheduleItem).filter(ScheduleItem.schedule_id == existing.id).order_by(ScheduleItem.id.asc()).all()
            return _format_schedule_response(existing, items)

    # Archive previous schedules for this date
    db.query(StudySchedule).filter(
        StudySchedule.user_id == current_user.id,
        StudySchedule.target_date == target_date
    ).update({"status": "archived"})

    # Fetch profile for daily free hours
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    available_hours = req.override_available_hours or (profile.daily_free_hours if profile else 4.0)

    # Fetch latest wellbeing record (today or latest)
    wellbeing = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id,
        WellbeingRecord.date <= target_date
    ).order_by(WellbeingRecord.date.desc()).first()

    # Fetch user's tasks
    tasks = db.query(Task).filter(Task.user_id == current_user.id).all()

    # Run AI Scheduling Engine
    new_schedule, new_items = generate_smart_schedule(
        tasks=tasks,
        wellbeing=wellbeing,
        available_hours=available_hours,
        target_date=target_date
    )
    new_schedule.user_id = current_user.id
    db.add(new_schedule)
    db.commit()
    db.refresh(new_schedule)

    for item in new_items:
        item.schedule_id = new_schedule.id
        db.add(item)
    db.commit()

    saved_items = db.query(ScheduleItem).filter(ScheduleItem.schedule_id == new_schedule.id).order_by(ScheduleItem.id.asc()).all()
    return _format_schedule_response(new_schedule, saved_items)

@router.post("/recalculate-schedule", response_model=ScheduleResponse)
def recalculate_schedule(
    req: ScheduleGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    req.force_regenerate = True
    return generate_schedule(req, db, current_user)

@router.get("/recommendations", response_model=KNNRecommendationResponse)
def get_ai_recommendations(
    difficulty: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Fetch today's or latest wellbeing record
    wellbeing = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == current_user.id
    ).order_by(WellbeingRecord.date.desc()).first()

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    available_hours = profile.daily_free_hours if profile else 4.0

    sleep = wellbeing.sleep_hours if wellbeing else 7.0
    stress = wellbeing.stress_level if wellbeing else 5
    energy = wellbeing.energy_level if wellbeing else 6

    # Calculate historical completion rate
    total_tasks = db.query(Task).filter(Task.user_id == current_user.id).count()
    completed_tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.status == "completed").count()
    completion_rate = (completed_tasks / max(1, total_tasks)) if total_tasks > 0 else 0.70

    rec = knn_recommender.recommend(
        sleep_hours=sleep,
        stress_level=stress,
        energy_level=energy,
        available_hours=available_hours,
        task_difficulty=difficulty,
        historical_completion_rate=completion_rate
    )
    return rec
