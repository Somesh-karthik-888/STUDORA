from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, Subject, Task
from app.schemas.schemas import SubjectCreate, SubjectUpdate, SubjectResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/subjects", tags=["Subjects"])

@router.get("", response_model=List[SubjectResponse])
def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    results = []
    for s in subjects:
        task_count = db.query(Task).filter(Task.subject_id == s.id).count()
        results.append({
            "id": s.id,
            "user_id": s.user_id,
            "name": s.name,
            "code": s.code,
            "color": s.color or "#8B5CF6",
            "credit_hours": s.credit_hours or 3,
            "instructor": s.instructor,
            "created_at": s.created_at,
            "task_count": task_count
        })
    return results

@router.post("", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
def create_subject(
    subject_in: SubjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = Subject(
        user_id=current_user.id,
        name=subject_in.name,
        code=subject_in.code,
        color=subject_in.color or "#8B5CF6",
        credit_hours=subject_in.credit_hours or 3,
        instructor=subject_in.instructor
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
        "task_count": 0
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

    update_data = subject_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        if val is not None:
            setattr(subject, field, val)

    db.commit()
    db.refresh(subject)
    task_count = db.query(Task).filter(Task.subject_id == subject.id).count()
    return {
        "id": subject.id,
        "user_id": subject.user_id,
        "name": subject.name,
        "code": subject.code,
        "color": subject.color,
        "credit_hours": subject.credit_hours,
        "instructor": subject.instructor,
        "created_at": subject.created_at,
        "task_count": task_count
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
