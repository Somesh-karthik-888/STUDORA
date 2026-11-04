from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.database.models import User, Subject, Task, SyllabusUnit, SyllabusTopic
from app.schemas.schemas import (
    SubjectCreate, SubjectUpdate, SubjectResponse, SubjectDetailResponse,
    SyllabusUnitCreate, SyllabusUnitUpdate, SyllabusUnitResponse,
    SyllabusTopicCreate, SyllabusTopicUpdate, SyllabusTopicResponse,
    TaskResponse
)
from app.api.deps import get_current_user

router = APIRouter(prefix="/subjects", tags=["Subjects & Syllabus"])

def _calculate_syllabus_stats(subject: Subject):
    units = subject.syllabus_units or []
    total_units = len(units)
    all_topics = [t for u in units for t in (u.topics or [])]
    total_topics = len(all_topics)
    completed_topics = sum(1 for t in all_topics if t.is_completed)
    remaining_topics = max(0, total_topics - completed_topics)
    progress = round((completed_topics / total_topics) * 100.0, 1) if total_topics > 0 else 0.0
    return total_units, total_topics, completed_topics, remaining_topics, progress

def _format_unit_response(unit: SyllabusUnit) -> dict:
    topics = unit.topics or []
    total_topics = len(topics)
    completed_topics = sum(1 for t in topics if t.is_completed)
    progress = round((completed_topics / total_topics) * 100.0, 1) if total_topics > 0 else 0.0
    return {
        "id": unit.id,
        "subject_id": unit.subject_id,
        "unit_number": unit.unit_number,
        "title": unit.title,
        "description": unit.description,
        "created_at": unit.created_at,
        "topics": topics,
        "total_topics": total_topics,
        "completed_topics": completed_topics,
        "progress_percentage": progress
    }

@router.get("", response_model=List[SubjectResponse])
def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    results = []
    for s in subjects:
        task_count = db.query(Task).filter(Task.subject_id == s.id).count()
        tot_units, tot_topics, comp_topics, _, progress = _calculate_syllabus_stats(s)
        results.append({
            "id": s.id,
            "user_id": s.user_id,
            "name": s.name,
            "code": s.code,
            "color": s.color or "#8B5CF6",
            "credit_hours": s.credit_hours or 3,
            "instructor": s.instructor,
            "created_at": s.created_at,
            "task_count": task_count,
            "total_units": tot_units,
            "total_topics": tot_topics,
            "completed_topics": comp_topics,
            "syllabus_progress_percentage": progress
        })
    return results

@router.post("", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
def create_subject(
    subject_in: SubjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Prevent duplicate subjects for the same student (by name or course code)
    name_clean = subject_in.name.strip().lower()
    code_clean = subject_in.code.strip().lower() if subject_in.code else None

    query = db.query(Subject).filter(
        Subject.user_id == current_user.id,
        func.lower(Subject.name) == name_clean
    )
    if code_clean:
        query = db.query(Subject).filter(
            Subject.user_id == current_user.id,
            (func.lower(Subject.name) == name_clean) | (func.lower(Subject.code) == code_clean)
        )
    existing = query.first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A subject with name '{subject_in.name}' or code '{subject_in.code}' already exists."
        )

    subject = Subject(
        user_id=current_user.id,
        name=subject_in.name.strip(),
        code=subject_in.code.strip().upper() if subject_in.code else None,
        color=subject_in.color or "#8B5CF6",
        credit_hours=subject_in.credit_hours or 3,
        instructor=subject_in.instructor.strip() if subject_in.instructor else None
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return {
        "id": subject.id,
        "user_id": subject.user_id,
        "name": subject.name,
        "code": subject.code,
        "color": subject.color,
        "credit_hours": subject.credit_hours,
        "instructor": subject.instructor,
        "created_at": subject.created_at,
        "task_count": 0,
        "total_units": 0,
        "total_topics": 0,
        "completed_topics": 0,
        "syllabus_progress_percentage": 0.0
    }

@router.get("/{subject_id}", response_model=SubjectDetailResponse)
def get_subject_detail(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    tasks = db.query(Task).filter(Task.subject_id == subject.id).order_by(Task.due_date.asc()).all()
    task_responses = []
    for t in tasks:
        task_responses.append({
            "id": t.id,
            "user_id": t.user_id,
            "subject_id": t.subject_id,
            "subject_name": subject.name,
            "subject_color": subject.color,
            "title": t.title,
            "description": t.description,
            "task_type": t.task_type,
            "due_date": t.due_date,
            "difficulty": t.difficulty,
            "urgency": t.urgency,
            "grade_weight": t.grade_weight,
            "estimated_duration": t.estimated_duration,
            "progress": t.progress,
            "status": t.status,
            "calculated_priority": getattr(t, "calculated_priority", 0.0),
            "created_at": t.created_at
        })

    tot_units, tot_topics, comp_topics, rem_topics, progress = _calculate_syllabus_stats(subject)
    unit_responses = [_format_unit_response(u) for u in subject.syllabus_units]

    return {
        "id": subject.id,
        "user_id": subject.user_id,
        "name": subject.name,
        "code": subject.code,
        "color": subject.color,
        "credit_hours": subject.credit_hours,
        "instructor": subject.instructor,
        "created_at": subject.created_at,
        "task_count": len(tasks),
        "total_units": tot_units,
        "total_topics": tot_topics,
        "completed_topics": comp_topics,
        "remaining_topics": rem_topics,
        "syllabus_progress_percentage": progress,
        "enrolled_tasks": task_responses,
        "syllabus_units": unit_responses
    }

@router.put("/{subject_id}", response_model=SubjectResponse)
def update_subject(
    subject_id: int,
    subject_in: SubjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    # Check for conflict with another subject belonging to the same user
    if subject_in.name or subject_in.code:
        check_name = (subject_in.name or subject.name).strip().lower()
        check_code = (subject_in.code or subject.code or "").strip().lower()
        conflict = db.query(Subject).filter(
            Subject.user_id == current_user.id,
            Subject.id != subject_id,
            (func.lower(Subject.name) == check_name) | (
                (Subject.code != None) & (func.lower(Subject.code) == check_code)
            )
        ).first()
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Another subject with this name or course code already exists."
            )

    update_data = subject_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        if val is not None:
            if isinstance(val, str):
                val = val.strip()
                if field == "code":
                    val = val.upper()
            setattr(subject, field, val)

    db.commit()
    db.refresh(subject)
    task_count = db.query(Task).filter(Task.subject_id == subject.id).count()
    tot_units, tot_topics, comp_topics, _, progress = _calculate_syllabus_stats(subject)
    return {
        "id": subject.id,
        "user_id": subject.user_id,
        "name": subject.name,
        "code": subject.code,
        "color": subject.color,
        "credit_hours": subject.credit_hours,
        "instructor": subject.instructor,
        "created_at": subject.created_at,
        "task_count": task_count,
        "total_units": tot_units,
        "total_topics": tot_topics,
        "completed_topics": comp_topics,
        "syllabus_progress_percentage": progress
    }

@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    db.delete(subject)
    db.commit()
    return None

# ========================================================
# SYLLABUS UNITS ENDPOINTS
# ========================================================

@router.post("/{subject_id}/units", response_model=SyllabusUnitResponse, status_code=status.HTTP_201_CREATED)
def create_syllabus_unit(
    subject_id: int,
    unit_in: SyllabusUnitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    # If unit_number not specified or default, assign next sequential number
    existing_max = db.query(func.max(SyllabusUnit.unit_number)).filter(SyllabusUnit.subject_id == subject.id).scalar() or 0
    assigned_num = unit_in.unit_number if unit_in.unit_number and unit_in.unit_number > existing_max else existing_max + 1

    unit = SyllabusUnit(
        subject_id=subject.id,
        unit_number=assigned_num,
        title=unit_in.title.strip(),
        description=unit_in.description.strip() if unit_in.description else None
    )
    db.add(unit)
    db.commit()
    db.refresh(unit)
    return _format_unit_response(unit)

@router.put("/{subject_id}/units/{unit_id}", response_model=SyllabusUnitResponse)
def update_syllabus_unit(
    subject_id: int,
    unit_id: int,
    unit_in: SyllabusUnitUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    unit = db.query(SyllabusUnit).join(Subject).filter(
        SyllabusUnit.id == unit_id,
        SyllabusUnit.subject_id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not unit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Syllabus unit not found")

    if unit_in.title is not None:
        unit.title = unit_in.title.strip()
    if unit_in.description is not None:
        unit.description = unit_in.description.strip()
    if unit_in.unit_number is not None:
        unit.unit_number = unit_in.unit_number

    db.commit()
    db.refresh(unit)
    return _format_unit_response(unit)

@router.delete("/{subject_id}/units/{unit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_syllabus_unit(
    subject_id: int,
    unit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    unit = db.query(SyllabusUnit).join(Subject).filter(
        SyllabusUnit.id == unit_id,
        SyllabusUnit.subject_id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not unit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Syllabus unit not found")

    db.delete(unit)
    db.commit()
    return None

# ========================================================
# SYLLABUS TOPICS ENDPOINTS
# ========================================================

@router.post("/{subject_id}/units/{unit_id}/topics", response_model=SyllabusTopicResponse, status_code=status.HTTP_201_CREATED)
def create_syllabus_topic(
    subject_id: int,
    unit_id: int,
    topic_in: SyllabusTopicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    unit = db.query(SyllabusUnit).join(Subject).filter(
        SyllabusUnit.id == unit_id,
        SyllabusUnit.subject_id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not unit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Syllabus unit not found")

    existing_max_order = db.query(func.max(SyllabusTopic.order_index)).filter(SyllabusTopic.unit_id == unit.id).scalar() or 0
    assigned_order = topic_in.order_index if topic_in.order_index and topic_in.order_index > existing_max_order else existing_max_order + 1

    topic = SyllabusTopic(
        unit_id=unit.id,
        title=topic_in.title.strip(),
        estimated_hours=topic_in.estimated_hours or 1.0,
        is_completed=False,
        order_index=assigned_order
    )
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return topic

@router.put("/{subject_id}/units/{unit_id}/topics/{topic_id}", response_model=SyllabusTopicResponse)
def update_syllabus_topic(
    subject_id: int,
    unit_id: int,
    topic_id: int,
    topic_in: SyllabusTopicUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topic = db.query(SyllabusTopic).join(SyllabusUnit).join(Subject).filter(
        SyllabusTopic.id == topic_id,
        SyllabusTopic.unit_id == unit_id,
        SyllabusUnit.subject_id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")

    if topic_in.title is not None:
        topic.title = topic_in.title.strip()
    if topic_in.estimated_hours is not None:
        topic.estimated_hours = topic_in.estimated_hours
    if topic_in.order_index is not None:
        topic.order_index = topic_in.order_index
    if topic_in.is_completed is not None:
        topic.is_completed = topic_in.is_completed
        topic.completed_at = datetime.utcnow() if topic.is_completed else None

    db.commit()
    db.refresh(topic)
    return topic

@router.patch("/{subject_id}/units/{unit_id}/topics/{topic_id}/toggle", response_model=SyllabusTopicResponse)
def toggle_syllabus_topic(
    subject_id: int,
    unit_id: int,
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topic = db.query(SyllabusTopic).join(SyllabusUnit).join(Subject).filter(
        SyllabusTopic.id == topic_id,
        SyllabusTopic.unit_id == unit_id,
        SyllabusUnit.subject_id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")

    topic.is_completed = not topic.is_completed
    topic.completed_at = datetime.utcnow() if topic.is_completed else None
    db.commit()
    db.refresh(topic)
    return topic

@router.delete("/{subject_id}/units/{unit_id}/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_syllabus_topic(
    subject_id: int,
    unit_id: int,
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topic = db.query(SyllabusTopic).join(SyllabusUnit).join(Subject).filter(
        SyllabusTopic.id == topic_id,
        SyllabusTopic.unit_id == unit_id,
        SyllabusUnit.subject_id == subject_id,
        Subject.user_id == current_user.id
    ).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")

    db.delete(topic)
    db.commit()
    return None
