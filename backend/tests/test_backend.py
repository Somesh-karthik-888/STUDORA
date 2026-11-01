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
