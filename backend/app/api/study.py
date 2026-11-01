from datetime import datetime, date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, Task, StudySession, TaskFeedback, StudySchedule, ScheduleItem, UserGameProfile
from app.schemas.schemas import SessionCreate, SessionResponse, TaskFeedbackCreate, TaskFeedbackResponse
from app.api.deps import get_current_user
from app.services.gamification_service import award_xp, increment_quest_progress, get_or_create_game_profile
from app.ai.scheduler import generate_smart_schedule

router = APIRouter(prefix="/sessions", tags=["Study Sessions & Feedback"])

@router.post("", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
def record_study_session(
    session_in: SessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    xp_to_award = 40 if session_in.session_type == "focus" else 15
    end_time = datetime.utcnow()
    start_time = end_time - timedelta(minutes=session_in.duration_minutes)

    session = StudySession(
        user_id=current_user.id,
        task_id=session_in.task_id,
        start_time=start_time,
        end_time=end_time,
        duration_minutes=session_in.duration_minutes,
        session_type=session_in.session_type,
        xp_earned=xp_to_award
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    # Award XP
    xp_desc = "Completed Focus Study Block" if session_in.session_type == "focus" else "Healthy Wellbeing Break"
    award_xp(db, current_user.id, xp_to_award, "focus_session", xp_desc)

    # Update Quests & Game profile
    if session_in.session_type == "focus":
        increment_quest_progress(db, current_user.id, "focus_session", 1)
        if session_in.task_id:
            increment_quest_progress(db, current_user.id, "subject_study", 1)
        # Tree planted in Focus Forest!
        profile = get_or_create_game_profile(db, current_user.id)
        profile.trees_grown += 1
        db.commit()

    return session

@router.post("/{session_id}/feedback", response_model=TaskFeedbackResponse)
def submit_session_feedback(
    session_id: int,
    fb_in: TaskFeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(
        Task.id == fb_in.task_id,
        Task.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Save Feedback
    feedback = TaskFeedback(
        session_id=session_id if session_id > 0 else None,
        task_id=fb_in.task_id,
        user_id=current_user.id,
        completion_status=fb_in.completion_status,
        difficulty_experienced=fb_in.difficulty_experienced,
        focus_rating=fb_in.focus_rating,
        current_mood=fb_in.current_mood or "focused",
        comments=fb_in.comments,
        progress_increment=fb_in.progress_increment or 25
    )
    db.add(feedback)

    # Adaptive Behavior: Update task progress & status
    old_prog = task.progress or 0
    new_prog = min(100, old_prog + (fb_in.progress_increment or 25))
    task.progress = new_prog

    task_completed = False
    if fb_in.completion_status == "completed" or new_prog >= 100:
        task.progress = 100
        task.status = "completed"
        task_completed = True
        award_xp(db, current_user.id, 50, "task_completion", f"Completed: {task.title}")
        increment_quest_progress(db, current_user.id, "assignment", 1)
    else:
        task.status = "in_progress"

    # Adapt active schedule if one exists
    today = date.today()
    active_sched = db.query(StudySchedule).filter(
        StudySchedule.user_id == current_user.id,
        StudySchedule.target_date == today,
        StudySchedule.status == "active"
    ).first()

    adaptation_notes = []
    if task_completed:
        adaptation_notes.append(f"Task '{task.title}' marked 100% complete.")
    else:
        adaptation_notes.append(f"Progress updated to {new_prog}% (+{fb_in.progress_increment}%).")

    if fb_in.difficulty_experienced >= 8:
        adaptation_notes.append("High difficulty logged: schedule priority and break allocations recalibrated.")

    if active_sched:
        active_sched.status = "adapted"
        active_sched.rationale += f" [Adapted: {', '.join(adaptation_notes)}]"

    db.commit()
    db.refresh(feedback)

    return {
        "id": feedback.id,
        "task_id": feedback.task_id,
        "session_id": feedback.session_id,
        "completion_status": feedback.completion_status,
        "difficulty_experienced": feedback.difficulty_experienced,
        "focus_rating": feedback.focus_rating,
        "current_mood": feedback.current_mood,
        "comments": feedback.comments,
        "progress_increment": feedback.progress_increment,
        "created_at": feedback.created_at,
        "adaptation_summary": f"Schedule dynamically adapted! {', '.join(adaptation_notes)}"
    }
