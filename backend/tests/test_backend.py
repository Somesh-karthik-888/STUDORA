from datetime import date, timedelta
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.session import Base
from app.database.models import User, StudentProfile, Subject, Task, WellbeingRecord, StudySchedule
from app.ai.scheduler import calculate_task_priority, evaluate_wellbeing, generate_smart_schedule
from app.ai.knn_recommender import knn_recommender
from app.services.gamification_service import (
    award_xp, get_or_create_game_profile, get_or_create_daily_quests,
    claim_quest_reward, increment_quest_progress, init_global_gamification_definitions
)
from app.services.demo_seeder import seed_demo_data

# In-memory SQLite for test isolation
engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
TestSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db():
    session = TestSession()
    try:
        yield session
    finally:
        session.close()

def test_priority_formula():
    """Verify Priority = αU + βD + γG + δPG formula and boundaries."""
    today = date.today()
    task = Task(
        title="Urgent Assignment",
        task_type="assignment",
        due_date=today + timedelta(days=1),
        urgency=9,
        difficulty=8,
        grade_weight=9,
        progress=20
    )
    priority = calculate_task_priority(task, today)
    assert 0.0 <= priority <= 1.0
    assert priority > 0.70

def test_wellbeing_states_and_capacity():
    """Verify the 3 wellbeing states: ENERGISED, BALANCED, and STRAINED."""
    # Strained
    strained_record = WellbeingRecord(sleep_hours=5.0, stress_level=8, energy_level=3)
    state, factor, rationale = evaluate_wellbeing(strained_record)
    assert state == "STRAINED"
    assert factor <= 0.65
    assert "Strained" in rationale

    # Energised
    energised_record = WellbeingRecord(sleep_hours=8.5, stress_level=2, energy_level=9)
    state_e, factor_e, rationale_e = evaluate_wellbeing(energised_record)
    assert state_e == "ENERGISED"
    assert factor_e >= 0.90
    assert "Energised" in rationale_e

    # Balanced
    balanced_record = WellbeingRecord(sleep_hours=7.0, stress_level=4, energy_level=6)
    state_b, factor_b, rationale_b = evaluate_wellbeing(balanced_record)
    assert state_b == "BALANCED"
    assert 0.75 <= factor_b <= 0.85

def test_smart_scheduler_respects_capacity():
    """Scheduler must never schedule beyond Available Hours * Wellbeing Factor."""
    today = date.today()
    task1 = Task(id=1, title="DBMS Normalization", task_type="assignment", due_date=today + timedelta(days=2), urgency=9, difficulty=7, grade_weight=8, estimated_duration=60, progress=0, status="pending")
    task2 = Task(id=2, title="ML Regression", task_type="assignment", due_date=today + timedelta(days=4), urgency=6, difficulty=8, grade_weight=8, estimated_duration=60, progress=0, status="pending")

    strained_record = WellbeingRecord(sleep_hours=5.0, stress_level=8, energy_level=3)
    schedule, items = generate_smart_schedule(
        tasks=[task1, task2],
        wellbeing=strained_record,
        available_hours=3.0,
        target_date=today
    )
    assert schedule.wellbeing_state == "STRAINED"
    # Capacity: 3.0h * 0.60 = 1.8h = 108 minutes max
    assert schedule.total_study_minutes <= 108
    assert len(items) > 0
    breaks = [item for item in items if item.is_break]
    assert len(breaks) > 0

def test_knn_recommender():
    """Verify KNN recommends shorter blocks under strain and longer blocks when energised."""
    rec_strained = knn_recommender.recommend(
        sleep_hours=5.0,
        stress_level=8,
        energy_level=3,
        available_hours=3.0,
        task_difficulty=7,
        historical_completion_rate=0.45
    )
    assert rec_strained["wellbeing_state"] == "STRAINED"
    assert rec_strained["recommended_focus_duration"] <= 30
    assert rec_strained["recommended_break_duration"] >= 10
    assert "KNN matched" in rec_strained["explanation"]

    rec_energised = knn_recommender.recommend(
        sleep_hours=8.5,
        stress_level=2,
        energy_level=9,
        available_hours=5.0,
        task_difficulty=8,
        historical_completion_rate=0.90
    )
    assert rec_energised["wellbeing_state"] == "ENERGISED"
    assert rec_energised["recommended_focus_duration"] >= 40
    assert rec_energised["recommended_break_duration"] <= 10

def test_gamification_xp_and_daily_cap(db):
    """Verify XP rewards, level progression and daily cap enforcement."""
    user = User(email="gamer@studora.edu", hashed_password="pw", full_name="Gamer Student")
    db.add(user)
    db.commit()

    # Award initial 100 XP
    res1 = award_xp(db, user.id, 100, "focus_session", "Focus block 1")
    assert res1["awarded"] == 100
    assert res1["total_xp"] == 100

    # Award 350 XP -> Total 450 XP, level should increase (450 // 200 + 1 = Level 3)
    res2 = award_xp(db, user.id, 350, "focus_session", "Focus block 2")
    assert res2["total_xp"] == 450
    assert res2["level"] == 3

    # Award another 100 XP -> daily cap is 500, so only 50 XP should be awarded
    res3 = award_xp(db, user.id, 100, "focus_session", "Focus block 3")
    assert res3["awarded"] == 50
    assert res3["total_xp"] == 500

    # Any further award should be capped at 0
    res4 = award_xp(db, user.id, 50, "focus_session", "Focus block 4")
    assert res4["awarded"] == 0
    assert "cap reached" in res4["message"]

def test_daily_quests_and_claiming(db):
    """Verify quest creation, progress tracking, and claiming rewards."""
    init_global_gamification_definitions(db)
    user = User(email="quester@studora.edu", hashed_password="pw", full_name="Quest Student")
    db.add(user)
    db.commit()

    quests = get_or_create_daily_quests(db, user.id)
    assert len(quests) >= 4

    # Increment focus session quest
    increment_quest_progress(db, user.id, "focus_session", increment=2)

    updated_quests = get_or_create_daily_quests(db, user.id)
    focus_q = next(q for q in updated_quests if q["quest_type"] == "focus_session")
    assert focus_q["current_count"] >= 2
    assert focus_q["can_claim"] is True

    # Claim quest reward
    claim_res = claim_quest_reward(db, user.id, focus_q["id"])
    assert claim_res["success"] is True

    # Duplicate claim attempt should fail
    dup_res = claim_quest_reward(db, user.id, focus_q["id"])
    assert dup_res["success"] is False

def test_demo_seeder(db):
    """Verify Rahul demo student seeding with 5 core subjects and tasks."""
    rahul = seed_demo_data(db, force_reset=True)
    assert rahul.email == "rahul@studora.edu"

    # Verify subjects
    subjects = db.query(Subject).filter(Subject.user_id == rahul.id).all()
    subject_names = [s.name for s in subjects]
    assert "Machine Learning" in subject_names
    assert "Database Management Systems" in subject_names
    assert "Computer Networks" in subject_names
    assert "Java Programming" in subject_names
    assert "Operating Systems" in subject_names

    # Verify tasks and assignments
    tasks = db.query(Task).filter(Task.user_id == rahul.id).all()
    assert len(tasks) >= 5

    # Verify wellbeing history & demonstration strained scenario
    today = date.today()
    today_wb = db.query(WellbeingRecord).filter(
        WellbeingRecord.user_id == rahul.id,
        WellbeingRecord.date == today
    ).first()
    assert today_wb is not None
    assert today_wb.sleep_hours == 5.0
    assert today_wb.stress_level == 8
    assert today_wb.energy_level == 3
    assert today_wb.wellbeing_state == "STRAINED"

def test_task_splitting_60min_with_35min_block():
    """
    Verify a 60-minute task with a recommended 35-minute focus block (BALANCED state).
    Expected result: Exactly 35 + 25 minutes, NOT 35 + 35 minutes.
    Sum of scheduled focus minutes must never exceed 60 minutes.
    Breaks must not be counted as task study duration.
    """
    today = date.today()
    task = Task(
        id=101,
        title="Theoretical Foundations Assignment",
        task_type="assignment",
        due_date=today + timedelta(days=3),
        urgency=7,
        difficulty=6,
        grade_weight=7,
        estimated_duration=60,
        progress=0,
        status="pending"
    )

    balanced_record = WellbeingRecord(sleep_hours=7.0, stress_level=4, energy_level=6)
    # Available hours: 3.0h * 0.80 = 144 mins capacity (plenty of room for 60m work + breaks)
    schedule, items = generate_smart_schedule(
        tasks=[task],
        wellbeing=balanced_record,
        available_hours=3.0,
        target_date=today
    )

    assert schedule.wellbeing_state == "BALANCED"
    
    # Filter focus study items vs break items
    study_items = [it for it in items if not it.is_break and it.task_id == 101]
    break_items = [it for it in items if it.is_break]

    # Must be split into exactly 2 sessions: 35 minutes and 25 minutes
    assert len(study_items) == 2, f"Expected 2 study sessions, got {len(study_items)}"
    assert study_items[0].duration_minutes == 35, f"Expected first session 35m, got {study_items[0].duration_minutes}m"
    assert study_items[1].duration_minutes == 25, f"Expected second session 25m, got {study_items[1].duration_minutes}m"

    # Total scheduled focus minutes must equal exactly 60 minutes
    total_task_minutes = sum(it.duration_minutes for it in study_items)
    assert total_task_minutes == 60, f"Expected 60 total focus minutes, got {total_task_minutes}"
    assert schedule.total_study_minutes == 60

    # Verify breaks are placed between sessions and not counted in study minutes
    assert len(break_items) == 1
    assert break_items[0].duration_minutes == 10
    assert schedule.total_break_minutes == 10

def test_completed_tasks_are_excluded():
    """Verify completed tasks (progress=100 or status='completed') are excluded from the schedule."""
    today = date.today()
    completed_task = Task(
        id=201,
        title="Finished Essay",
        task_type="coursework",
        due_date=today + timedelta(days=1),
        urgency=9,
        difficulty=8,
        grade_weight=9,
        estimated_duration=60,
        progress=100,
        status="completed"
    )
    pending_task = Task(
        id=202,
        title="Pending Analysis Lab",
        task_type="assignment",
        due_date=today + timedelta(days=2),
        urgency=8,
        difficulty=7,
        grade_weight=8,
        estimated_duration=35,
        progress=0,
        status="pending"
    )

    balanced_record = WellbeingRecord(sleep_hours=7.0, stress_level=4, energy_level=6)
    schedule, items = generate_smart_schedule(
        tasks=[completed_task, pending_task],
        wellbeing=balanced_record,
        available_hours=2.0,
        target_date=today
    )

    scheduled_task_ids = [it.task_id for it in items if not it.is_break]
    assert 201 not in scheduled_task_ids, "Completed task was scheduled!"
    assert 202 in scheduled_task_ids, "Pending task was not scheduled!"

def test_remaining_duration_updated_after_completed_sessions():
    """Verify remaining duration is reduced after completed sessions and prevents duplicate over-scheduling."""
    from app.database.models import StudySession

    today = date.today()
    task = Task(
        id=301,
        title="Comprehensive Term Project",
        task_type="project",
        due_date=today + timedelta(days=5),
        urgency=6,
        difficulty=7,
        grade_weight=8,
        estimated_duration=60,
        progress=0,
        status="in_progress"
    )
    # Simulate a 25-minute focus session already completed for this task
    past_session = StudySession(
        id=1,
        user_id=1,
        task_id=301,
        duration_minutes=25,
        session_type="focus"
    )
    task.sessions = [past_session]

    balanced_record = WellbeingRecord(sleep_hours=7.0, stress_level=4, energy_level=6)
    schedule, items = generate_smart_schedule(
        tasks=[task],
        wellbeing=balanced_record,
        available_hours=3.0,
        target_date=today
    )

    study_items = [it for it in items if not it.is_break and it.task_id == 301]
    # Remaining duration was 60 - 25 = 35 minutes
    # Under BALANCED (session_minutes=35), it should schedule exactly 1 session of 35 minutes!
    assert len(study_items) == 1
    assert study_items[0].duration_minutes == 35
    assert schedule.total_study_minutes == 35

def test_multi_task_scheduling_no_starvation_and_no_duplicates():
    """Verify multiple pending tasks are all considered in priority order without starvation or duplication."""
    today = date.today()
    task_a = Task(id=401, title="Task A Urgent", task_type="assignment", due_date=today + timedelta(days=1), urgency=9, difficulty=6, grade_weight=8, estimated_duration=45, progress=0, status="pending")
    task_b = Task(id=402, title="Task B Important", task_type="assignment", due_date=today + timedelta(days=2), urgency=7, difficulty=8, grade_weight=9, estimated_duration=35, progress=0, status="pending")
    task_c = Task(id=403, title="Task C Foundation", task_type="coursework", due_date=today + timedelta(days=4), urgency=5, difficulty=5, grade_weight=6, estimated_duration=35, progress=0, status="pending")

    balanced_record = WellbeingRecord(sleep_hours=7.0, stress_level=4, energy_level=6)
    # 4.0h * 0.80 = 192 mins capacity
    schedule, items = generate_smart_schedule(
        tasks=[task_a, task_b, task_c],
        wellbeing=balanced_record,
        available_hours=4.0,
        target_date=today
    )

    study_items = [it for it in items if not it.is_break]
    scheduled_ids = {it.task_id for it in study_items}

    # All three tasks must be scheduled (no starvation)
    assert 401 in scheduled_ids
    assert 402 in scheduled_ids
    assert 403 in scheduled_ids

    # Verify no task exceeds its estimated duration
    duration_by_task = {}
    for it in study_items:
        duration_by_task[it.task_id] = duration_by_task.get(it.task_id, 0) + it.duration_minutes

    assert duration_by_task[401] == 45, f"Expected 45m for Task A, got {duration_by_task[401]}"
    assert duration_by_task[402] == 35, f"Expected 35m for Task B, got {duration_by_task[402]}"
    assert duration_by_task[403] == 35, f"Expected 35m for Task C, got {duration_by_task[403]}"

def test_subject_duplicate_prevention(db):
    """Verify duplicate subject creation with same name or code is rejected."""
    from fastapi import HTTPException
    from app.schemas.schemas import SubjectCreate
    from app.api.subjects import create_subject

    user = User(email="subtester@studora.edu", hashed_password="pw", full_name="Subject Tester")
    db.add(user)
    db.commit()

    sub1_in = SubjectCreate(name="Algorithms & Complexity", code="CS615", credit_hours=4, instructor="Dr. Knuth")
    sub1 = create_subject(sub1_in, db, user)
    assert sub1["id"] is not None
    assert sub1["name"] == "Algorithms & Complexity"

    # Attempting to create duplicate with identical name should raise 400
    with pytest.raises(HTTPException) as exc_info:
        create_subject(sub1_in, db, user)
    assert exc_info.value.status_code == 400
    assert "already exists" in exc_info.value.detail

    # Attempting to create duplicate with same course code should raise 400
    sub2_in = SubjectCreate(name="Advanced Algorithms", code="CS615", credit_hours=3)
    with pytest.raises(HTTPException) as exc_info2:
        create_subject(sub2_in, db, user)
    assert exc_info2.value.status_code == 400
    assert "already exists" in exc_info2.value.detail

def test_syllabus_management_and_progress_tracking(db):
    """Verify adding units, adding topics, toggling completion, and tracking progress."""
    from app.schemas.schemas import SubjectCreate, SyllabusUnitCreate, SyllabusTopicCreate
    from app.api.subjects import (
        create_subject, get_subject_detail, create_syllabus_unit,
        create_syllabus_topic, toggle_syllabus_topic, delete_syllabus_topic
    )

    user = User(email="syllabustester@studora.edu", hashed_password="pw", full_name="Syllabus Tester")
    db.add(user)
    db.commit()

    sub = create_subject(SubjectCreate(name="Compiler Design", code="CS618"), db, user)
    subject_id = sub["id"]

    # 1. Add Syllabus Unit 1
    unit1_in = SyllabusUnitCreate(unit_number=1, title="Lexical Analysis", description="Finite automata & scanner generation")
    unit1 = create_syllabus_unit(subject_id, unit1_in, db, user)
    assert unit1["id"] is not None
    assert unit1["title"] == "Lexical Analysis"
    assert unit1["unit_number"] == 1

    # 2. Add Topics under Unit 1
    t1 = create_syllabus_topic(subject_id, unit1["id"], SyllabusTopicCreate(title="Regular Expressions to NFA", estimated_hours=2.0), db, user)
    t2 = create_syllabus_topic(subject_id, unit1["id"], SyllabusTopicCreate(title="DFA Minimization Algorithm", estimated_hours=2.5), db, user)
    assert t1.id is not None
    assert t2.id is not None

    # Check initial progress: 0 / 2 topics = 0%
    detail1 = get_subject_detail(subject_id, db, user)
    assert detail1["total_units"] == 1
    assert detail1["total_topics"] == 2
    assert detail1["completed_topics"] == 0
    assert detail1["remaining_topics"] == 2
    assert detail1["syllabus_progress_percentage"] == 0.0

    # 3. Toggle Topic 1 completion
    toggled = toggle_syllabus_topic(subject_id, unit1["id"], t1.id, db, user)
    assert toggled.is_completed is True

    # Check updated progress: 1 / 2 topics = 50%
    detail2 = get_subject_detail(subject_id, db, user)
    assert detail2["completed_topics"] == 1
    assert detail2["remaining_topics"] == 1
    assert detail2["syllabus_progress_percentage"] == 50.0

    # 4. Toggle Topic 2 completion -> 100%
    toggle_syllabus_topic(subject_id, unit1["id"], t2.id, db, user)
    detail3 = get_subject_detail(subject_id, db, user)
    assert detail3["completed_topics"] == 2
    assert detail3["remaining_topics"] == 0
    assert detail3["syllabus_progress_percentage"] == 100.0

    # 5. Delete Topic 2 -> remaining 1 topic, 1 completed = 100%
    delete_syllabus_topic(subject_id, unit1["id"], t2.id, db, user)
    detail4 = get_subject_detail(subject_id, db, user)
    assert detail4["total_topics"] == 1
    assert detail4["completed_topics"] == 1
    assert detail4["syllabus_progress_percentage"] == 100.0


