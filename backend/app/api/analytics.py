from datetime import date, datetime, timedelta
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.database.models import User, Subject, Task, StudySession, WellbeingRecord, UserGameProfile
from app.schemas.schemas import AnalyticsOverview, DailyStudyPoint, WellbeingTrendPoint
from app.api.deps import get_current_user
from app.services.gamification_service import get_or_create_game_profile

router = APIRouter(prefix="/analytics", tags=["Analytics & Insights"])

@router.get("/overview", response_model=AnalyticsOverview)
def get_analytics_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_subjects = db.query(Subject).filter(Subject.user_id == current_user.id).count()
    total_tasks = db.query(Task).filter(Task.user_id == current_user.id).count()
    total_assignments = db.query(Task).filter(Task.user_id == current_user.id, Task.task_type == "assignment").count()
    total_exams = db.query(Task).filter(Task.user_id == current_user.id, Task.task_type == "exam_prep").count()
    completed_tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.status == "completed").count()
    pending_tasks = total_tasks - completed_tasks

    # Upcoming deadlines within 7 days
    today = date.today()
    upcoming_7d = db.query(Task).filter(
        Task.user_id == current_user.id,
        Task.status != "completed",
        Task.due_date >= today,
        Task.due_date <= today + timedelta(days=7)
    ).count()

    completion_rate = round((completed_tasks / max(1, total_tasks)) * 100.0, 1) if total_tasks > 0 else 0.0

    # Total study time all time & this week
    total_study_mins = db.query(func.sum(StudySession.duration_minutes)).filter(
        StudySession.user_id == current_user.id,
        StudySession.session_type == "focus"
    ).scalar() or 0

    week_start = datetime.combine(today - timedelta(days=7), datetime.min.time())
    weekly_study_mins = db.query(func.sum(StudySession.duration_minutes)).filter(
        StudySession.user_id == current_user.id,
        StudySession.session_type == "focus",
        StudySession.created_at >= week_start
    ).scalar() or 0

    # Game stats
    game = get_or_create_game_profile(db, current_user.id)

    # Consistency percentage: active study days in past 7 days / 7 * 100
    active_days = min(7, game.current_streak)
    consistency_pct = round((active_days / 7.0) * 100.0, 1)

    return {
        "total_subjects": total_subjects,
        "total_assignments": total_assignments,
        "total_exams": total_exams,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "upcoming_deadlines_7days": upcoming_7d,
        "completion_rate_percentage": completion_rate,
        "total_study_minutes_all_time": int(total_study_mins),
        "weekly_study_minutes": int(weekly_study_mins),
        "study_consistency_percentage": consistency_pct,
        "total_xp": game.total_xp,
        "current_level": game.current_level,
        "current_streak": game.current_streak,
        "trees_grown": game.trees_grown or 0
    }

@router.get("/weekly", response_model=List[DailyStudyPoint])
def get_weekly_study_chart(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()
    results = []
    days_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    for i in range(days - 1, -1, -1):
        target_d = today - timedelta(days=i)
        start_dt = datetime.combine(target_d, datetime.min.time())
        end_dt = datetime.combine(target_d, datetime.max.time())

        focus_m = db.query(func.sum(StudySession.duration_minutes)).filter(
            StudySession.user_id == current_user.id,
            StudySession.session_type == "focus",
            StudySession.created_at >= start_dt,
            StudySession.created_at <= end_dt
        ).scalar() or 0

        break_m = db.query(func.sum(StudySession.duration_minutes)).filter(
            StudySession.user_id == current_user.id,
            StudySession.session_type.in_(["short_break", "long_break"]),
            StudySession.created_at >= start_dt,
            StudySession.created_at <= end_dt
        ).scalar() or 0

        results.append({
            "day": days_names[target_d.weekday()],
            "date": target_d.strftime("%b %d"),
            "focus_minutes": int(focus_m),
            "break_minutes": int(break_m)
        })

    return results

@router.get("/wellbeing", response_model=List[WellbeingTrendPoint])
def get_wellbeing_trends(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()
    days_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    results = []

    for i in range(days - 1, -1, -1):
        target_d = today - timedelta(days=i)
        rec = db.query(WellbeingRecord).filter(
            WellbeingRecord.user_id == current_user.id,
            WellbeingRecord.date == target_d
        ).first()

        if rec:
            results.append({
                "date": target_d.strftime("%b %d"),
                "day": days_names[target_d.weekday()],
                "sleep_hours": rec.sleep_hours,
                "stress_level": rec.stress_level,
                "energy_level": rec.energy_level,
                "wellbeing_factor": round(rec.wellbeing_factor, 2),
                "wellbeing_state": rec.wellbeing_state
            })
        else:
            # Baseline neutral day representation if no record
            results.append({
                "date": target_d.strftime("%b %d"),
                "day": days_names[target_d.weekday()],
                "sleep_hours": 7.0,
                "stress_level": 5,
                "energy_level": 6,
                "wellbeing_factor": 0.80,
                "wellbeing_state": "BALANCED"
            })

    return results
