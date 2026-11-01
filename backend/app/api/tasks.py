from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, Task, Subject
from app.schemas.schemas import TaskCreate, TaskUpdate, TaskResponse
from app.api.deps import get_current_user
from app.ai.scheduler import calculate_task_priority
from app.services.gamification_service import award_xp, increment_quest_progress

router = APIRouter(prefix="/tasks", tags=["Academic Tasks"])

def _format_task_response(task: Task) -> dict:
    return {
        "id": task.id,
        "user_id": task.user_id,
        "subject_id": task.subject_id,
        "subject_name": task.subject.name if task.subject else None,
        "subject_color": task.subject.color if task.subject else "#8B5CF6",
        "title": task.title,
        "description": task.description,
        "task_type": task.task_type or "assignment",
        "due_date": task.due_date,
        "difficulty": task.difficulty or 5,
        "urgency": task.urgency or 5,
        "grade_weight": task.grade_weight or 5,
        "estimated_duration": task.estimated_duration or 60,
        "progress": task.progress or 0,
        "status": task.status or "pending",
        "calculated_priority": task.calculated_priority or 0.0,
        "created_at": task.created_at
    }

@router.get("", response_model=List[TaskResponse])
def get_tasks(
    status_filter: Optional[str] = Query(None, alias="status"),
    task_type: Optional[str] = Query(None),
    subject_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task).filter(Task.user_id == current_user.id)
    if status_filter:
        query = query.filter(Task.status == status_filter)
    if task_type:
        query = query.filter(Task.task_type == task_type)
    if subject_id:
        query = query.filter(Task.subject_id == subject_id)

    tasks = query.order_by(Task.due_date.asc()).all()
    today = date.today()
    for t in tasks:
        t.calculated_priority = calculate_task_priority(t, today)

    return [_format_task_response(t) for t in tasks]

@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if task_in.subject_id:
        subj = db.query(Subject).filter(
            Subject.id == task_in.subject_id,
            Subject.user_id == current_user.id
        ).first()
        if not subj:
            raise HTTPException(status_code=400, detail="Invalid subject ID")

    today = date.today()
    task = Task(
        user_id=current_user.id,
        subject_id=task_in.subject_id,
        title=task_in.title,
        description=task_in.description,
        task_type=task_in.task_type,
        due_date=task_in.due_date,
        difficulty=task_in.difficulty,
        urgency=task_in.urgency,
        grade_weight=task_in.grade_weight,
        estimated_duration=task_in.estimated_duration,
        progress=task_in.progress,
        status=task_in.status
    )
    task.calculated_priority = calculate_task_priority(task, today)
    db.add(task)
    db.commit()
    db.refresh(task)

    # If created directly as completed
    if task.status == "completed" or task.progress == 100:
        award_xp(db, current_user.id, 50, "task_completion", f"Completed: {task.title}")
        increment_quest_progress(db, current_user.id, "assignment", 1)

    return _format_task_response(task)

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_in: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    old_status = task.status
    old_progress = task.progress

    update_data = task_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        if val is not None:
            setattr(task, field, val)

    # Sync status with progress
    if task.progress >= 100 and task.status != "completed":
        task.status = "completed"
    elif task.status == "completed" and task.progress < 100:
        task.progress = 100
    elif task.progress > 0 and task.progress < 100 and task.status == "pending":
        task.status = "in_progress"

    today = date.today()
    task.calculated_priority = calculate_task_priority(task, today)
    db.commit()
    db.refresh(task)

    # Reward if newly completed
    if (task.status == "completed" and old_status != "completed") or (task.progress == 100 and (old_progress or 0) < 100):
        award_xp(db, current_user.id, 50, "task_completion", f"Completed: {task.title}")
        increment_quest_progress(db, current_user.id, "assignment", 1)

    return _format_task_response(task)

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    db.delete(task)
    db.commit()
    return None
