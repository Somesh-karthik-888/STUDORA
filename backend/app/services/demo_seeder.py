from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from app.core.security import hash_password
from app.database.models import (
    User, StudentProfile, Subject, Task, WellbeingRecord, 
    UserGameProfile, StudySession, TaskFeedback, XPTransaction
)
from app.services.gamification_service import init_global_gamification_definitions

def seed_demo_data(db: Session, force_reset: bool = False) -> User:
    """
    Seeds standard college demonstration student:
    Rahul - B.Tech CSE, Third Year with 5 core subjects, realistic assignments,
    and the demonstration strained scenario.
    """
    init_global_gamification_definitions(db)

    existing_user = db.query(User).filter(User.email == "rahul@studora.edu").first()
    if existing_user:
        if not force_reset:
            return existing_user
        # Clean up existing records for fresh demo reset
        db.delete(existing_user)
        db.commit()

    # 1. Create Rahul
    rahul = User(
        email="rahul@studora.edu",
        hashed_password=hash_password("Rahul123!"),
        full_name="Rahul Sharma"
    )
    db.add(rahul)
    db.commit()
    db.refresh(rahul)

    # 2. Student Profile
    profile = StudentProfile(
        user_id=rahul.id,
        college="Apex Institute of Technology",
        course="B.Tech Computer Science & Engineering",
        academic_year="Third Year",
        semester="Semester 6",
        daily_free_hours=3.0,
        learning_preferences="Interactive code practice, spaced repetition & visual diagrams",
        academic_goals="Master DBMS & ML core concepts, achieve 9.2 GPA, and maintain work-life wellbeing balance."
    )
    db.add(profile)

    # 3. Game Profile
    game_profile = UserGameProfile(
        user_id=rahul.id,
        total_xp=240,
        current_level=2,
        current_streak=4,
        longest_streak=6,
        last_active_date=date.today(),
        trees_grown=3,
        avatar_state="STRAINED"
    )
    db.add(game_profile)

    # 4. Enrolled Subjects
    subjects_data = [
        {"name": "Machine Learning", "code": "CS601", "color": "#8B5CF6", "credit_hours": 4, "instructor": "Dr. Aris Thorne"},
        {"name": "Database Management Systems", "code": "CS602", "color": "#3B82F6", "credit_hours": 4, "instructor": "Prof. Maya Sen"},
        {"name": "Computer Networks", "code": "CS603", "color": "#10B981", "credit_hours": 3, "instructor": "Dr. Rajesh K."},
        {"name": "Java Programming", "code": "CS604", "color": "#F59E0B", "credit_hours": 3, "instructor": "Prof. Alok Verma"},
        {"name": "Operating Systems", "code": "CS605", "color": "#EC4899", "credit_hours": 4, "instructor": "Dr. Sarah Lin"},
    ]
    created_subjects = {}
    for s in subjects_data:
        subj = Subject(user_id=rahul.id, **s)
        db.add(subj)
        db.flush()
        created_subjects[subj.name] = subj

    # 5. Tasks, Assignments and Examinations
    today = date.today()
    tasks_data = [
        {
            "subject": "Database Management Systems",
            "title": "DBMS Normalization & SQL Queries Assignment",
            "description": "Solve 3NF & BCNF decomposition proofs and write complex join queries.",
            "task_type": "assignment",
            "due_date": today + timedelta(days=2),
            "difficulty": 7,
            "urgency": 9,
            "grade_weight": 8,
            "estimated_duration": 60,
            "progress": 25,
            "status": "in_progress",
        },
        {
            "subject": "Machine Learning",
            "title": "Gradient Descent & Regression Analysis",
            "description": "Implement cost function derivation and evaluate RMSE on synthetic dataset.",
            "task_type": "assignment",
            "due_date": today + timedelta(days=4),
            "difficulty": 8,
            "urgency": 7,
            "grade_weight": 9,
            "estimated_duration": 90,
            "progress": 40,
            "status": "in_progress",
        },
        {
            "subject": "Database Management Systems",
            "title": "DBMS Final Boss: Theory & Mock Sprint",
            "description": "Comprehensive midterm preparation: Transactions, ACID properties, B+ Trees.",
            "task_type": "exam_prep",
            "due_date": today + timedelta(days=5),
            "difficulty": 9,
            "urgency": 9,
            "grade_weight": 10,
            "estimated_duration": 120,
            "progress": 30,
            "status": "in_progress",
        },
        {
            "subject": "Computer Networks",
            "title": "TCP/UDP Socket Programming Lab",
            "description": "Implement multi-threaded client-server echo protocol in Python.",
            "task_type": "coursework",
            "due_date": today + timedelta(days=6),
            "difficulty": 6,
            "urgency": 6,
            "grade_weight": 7,
            "estimated_duration": 60,
            "progress": 0,
            "status": "pending",
        },
        {
            "subject": "Operating Systems",
            "title": "Deadlock Banker's Algorithm Simulation",
            "description": "Verify resource allocation graphs and safe state validation.",
            "task_type": "assignment",
            "due_date": today + timedelta(days=8),
            "difficulty": 7,
            "urgency": 5,
            "grade_weight": 6,
            "estimated_duration": 45,
            "progress": 60,
            "status": "in_progress",
        },
        {
            "subject": "Java Programming",
            "title": "Spring Boot REST Microservice Project",
            "description": "Build student enrollment endpoints with JWT security validation.",
            "task_type": "project",
            "due_date": today + timedelta(days=12),
            "difficulty": 8,
            "urgency": 4,
            "grade_weight": 8,
            "estimated_duration": 120,
            "progress": 15,
            "status": "pending",
        },
    ]

    for td in tasks_data:
        subj_name = td.pop("subject")
        subj = created_subjects.get(subj_name)
        task = Task(user_id=rahul.id, subject_id=subj.id if subj else None, **td)
        db.add(task)

    # 6. Wellbeing History & Demonstration Scenario
    # Demonstration Scenario Requirement 17:
    # Sleep: 5.0 hours, Stress: 8/10, Energy: 3/10, Available study time: 3.0 hours -> STRAINED
    past_days = [
        {"days_ago": 4, "sleep": 7.5, "stress": 4, "energy": 7, "mood": "calm", "state": "BALANCED"},
        {"days_ago": 3, "sleep": 8.0, "stress": 3, "energy": 8, "mood": "energized", "state": "ENERGISED"},
        {"days_ago": 2, "sleep": 6.5, "stress": 6, "energy": 6, "mood": "focused", "state": "BALANCED"},
        {"days_ago": 1, "sleep": 5.5, "stress": 7, "energy": 4, "mood": "tired", "state": "STRAINED"},
        # Today's official demo scenario:
        {"days_ago": 0, "sleep": 5.0, "stress": 8, "energy": 3, "mood": "anxious", "state": "STRAINED"},
    ]

    for p in past_days:
        r_date = today - timedelta(days=p["days_ago"])
        rec = WellbeingRecord(
            user_id=rahul.id,
            date=r_date,
            sleep_hours=p["sleep"],
            stress_level=p["stress"],
            energy_level=p["energy"],
            mood=p["mood"],
            wellbeing_factor=0.60 if p["state"] == "STRAINED" else (0.95 if p["state"] == "ENERGISED" else 0.80),
            wellbeing_state=p["state"],
            notes="Demo demonstration data: Academic workload tracking with wellbeing."
        )
        db.add(rec)

    # 7. Seed sample historical study session
    session = StudySession(
        user_id=rahul.id,
        duration_minutes=25,
        session_type="focus",
        xp_earned=40,
        start_time=datetime.utcnow() - timedelta(hours=2),
        end_time=datetime.utcnow() - timedelta(hours=2) + timedelta(minutes=25)
    )
    db.add(session)
    db.flush()

    feedback = TaskFeedback(
        session_id=session.id,
        task_id=1,
        user_id=rahul.id,
        completion_status="partial",
        difficulty_experienced=7,
        focus_rating=4,
        current_mood="tired",
        comments="Made good headway on 3NF normalization proofs, but fatigued from late night study.",
        progress_increment=25
    )
    db.add(feedback)

    # XP transaction record
    db.add(XPTransaction(user_id=rahul.id, amount=40, source="focus_session", description="Focus Sprint - DBMS"))
    db.add(XPTransaction(user_id=rahul.id, amount=25, source="wellbeing_checkin", description="Morning Wellbeing Check-in"))

    db.commit()
    return rahul
