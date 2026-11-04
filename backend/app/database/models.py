from datetime import datetime, date
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Date, Text
from sqlalchemy.orm import relationship
from app.database.session import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    subjects = relationship("Subject", back_populates="user", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="user", cascade="all, delete-orphan")
    wellbeing_records = relationship("WellbeingRecord", back_populates="user", cascade="all, delete-orphan")
    schedules = relationship("StudySchedule", back_populates="user", cascade="all, delete-orphan")
    sessions = relationship("StudySession", back_populates="user", cascade="all, delete-orphan")
    game_profile = relationship("UserGameProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    xp_transactions = relationship("XPTransaction", back_populates="user", cascade="all, delete-orphan")
    user_achievements = relationship("UserAchievement", back_populates="user", cascade="all, delete-orphan")
    quest_progress = relationship("UserQuestProgress", back_populates="user", cascade="all, delete-orphan")
    feedbacks = relationship("TaskFeedback", back_populates="user", cascade="all, delete-orphan")


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    college = Column(String(255), default="Engineering Institute")
    course = Column(String(255), default="B.Tech Computer Science")
    academic_year = Column(String(50), default="Third Year")
    semester = Column(String(50), default="Semester 6")
    daily_free_hours = Column(Float, default=4.0)
    learning_preferences = Column(String(255), default="Visual and Hands-on Coding")
    academic_goals = Column(Text, default="Maintain 9+ GPA and master System Design")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="profile")


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(50), nullable=True)
    color = Column(String(50), default="#8B5CF6")
    credit_hours = Column(Integer, default=3)
    instructor = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="subjects")
    tasks = relationship("Task", back_populates="subject", cascade="all, delete-orphan")
    syllabus_units = relationship("SyllabusUnit", back_populates="subject", cascade="all, delete-orphan", order_by="SyllabusUnit.unit_number")


class SyllabusUnit(Base):
    __tablename__ = "syllabus_units"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    unit_number = Column(Integer, default=1)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    subject = relationship("Subject", back_populates="syllabus_units")
    topics = relationship("SyllabusTopic", back_populates="unit", cascade="all, delete-orphan", order_by="SyllabusTopic.order_index")


class SyllabusTopic(Base):
    __tablename__ = "syllabus_topics"

    id = Column(Integer, primary_key=True, index=True)
    unit_id = Column(Integer, ForeignKey("syllabus_units.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    estimated_hours = Column(Float, default=1.0)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    unit = relationship("SyllabusUnit", back_populates="topics")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    task_type = Column(String(50), default="assignment")  # assignment, exam_prep, revision, coursework, project
    due_date = Column(Date, nullable=False)
    difficulty = Column(Integer, default=5)       # 1 - 10
    urgency = Column(Integer, default=5)          # 1 - 10
    grade_weight = Column(Integer, default=5)     # 1 - 10
    estimated_duration = Column(Integer, default=60) # minutes
    progress = Column(Integer, default=0)         # 0 - 100%
    status = Column(String(50), default="pending") # pending, in_progress, completed
    calculated_priority = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="tasks")
    subject = relationship("Subject", back_populates="tasks")
    schedule_items = relationship("ScheduleItem", back_populates="task")
    feedbacks = relationship("TaskFeedback", back_populates="task")
    sessions = relationship("StudySession", back_populates="task")


class WellbeingRecord(Base):
    __tablename__ = "wellbeing_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    sleep_hours = Column(Float, nullable=False)    # e.g., 7.5
    stress_level = Column(Integer, nullable=False) # 1 - 10
    energy_level = Column(Integer, nullable=False) # 1 - 10
    mood = Column(String(50), default="calm")      # calm, motivated, tired, anxious, energized
    wellbeing_factor = Column(Float, default=0.8)  # 0.0 - 1.0
    wellbeing_state = Column(String(50), default="BALANCED") # ENERGISED, BALANCED, STRAINED
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="wellbeing_records")


class StudySchedule(Base):
    __tablename__ = "study_schedules"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    generated_date = Column(Date, default=date.today)
    target_date = Column(Date, nullable=False)
    wellbeing_state = Column(String(50), default="BALANCED")
    wellbeing_factor = Column(Float, default=0.8)
    total_study_minutes = Column(Integer, default=0)
    total_break_minutes = Column(Integer, default=0)
    rationale = Column(Text, nullable=True)
    status = Column(String(50), default="active") # active, adapted, archived
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="schedules")
    items = relationship("ScheduleItem", back_populates="schedule", cascade="all, delete-orphan")


class ScheduleItem(Base):
    __tablename__ = "schedule_items"

    id = Column(Integer, primary_key=True, index=True)
    schedule_id = Column(Integer, ForeignKey("study_schedules.id", ondelete="CASCADE"), nullable=False, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    start_time = Column(String(10), nullable=False) # e.g. "09:00"
    end_time = Column(String(10), nullable=False)   # e.g. "09:45"
    duration_minutes = Column(Integer, nullable=False)
    is_break = Column(Boolean, default=False)
    reason = Column(String(255), nullable=True)
    is_completed = Column(Boolean, default=False)

    schedule = relationship("StudySchedule", back_populates="items")
    task = relationship("Task", back_populates="schedule_items")


class StudySession(Base):
    __tablename__ = "study_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True)
    start_time = Column(DateTime, default=datetime.utcnow)
    end_time = Column(DateTime, nullable=True)
    duration_minutes = Column(Integer, nullable=False)
    session_type = Column(String(50), default="focus") # focus, short_break, long_break
    xp_earned = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="sessions")
    task = relationship("Task", back_populates="sessions")
    feedbacks = relationship("TaskFeedback", back_populates="session", cascade="all, delete-orphan")


class TaskFeedback(Base):
    __tablename__ = "task_feedbacks"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("study_sessions.id", ondelete="SET NULL"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    completion_status = Column(String(50), default="partial") # completed, partial, not_completed
    difficulty_experienced = Column(Integer, default=5)       # 1 - 10
    focus_rating = Column(Integer, default=4)                 # 1 - 5
    current_mood = Column(String(50), default="neutral")
    comments = Column(Text, nullable=True)
    progress_increment = Column(Integer, default=25)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="feedbacks")
    task = relationship("Task", back_populates="feedbacks")
    session = relationship("StudySession", back_populates="feedbacks")


class UserGameProfile(Base):
    __tablename__ = "user_game_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    total_xp = Column(Integer, default=0)
    current_level = Column(Integer, default=1)
    current_streak = Column(Integer, default=1)
    longest_streak = Column(Integer, default=1)
    last_active_date = Column(Date, default=date.today)
    trees_grown = Column(Integer, default=0)
    avatar_state = Column(String(50), default="BALANCED") # ENERGISED, BALANCED, STRAINED
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="game_profile")


class XPTransaction(Base):
    __tablename__ = "xp_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    amount = Column(Integer, nullable=False)
    source = Column(String(100), nullable=False) # task_completion, focus_session, wellbeing_checkin, break, quest
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="xp_transactions")


class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(100), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(String(255), nullable=False)
    icon = Column(String(100), default="Award")
    category = Column(String(50), default="general")
    xp_reward = Column(Integer, default=50)

    user_achievements = relationship("UserAchievement", back_populates="achievement", cascade="all, delete-orphan")


class UserAchievement(Base):
    __tablename__ = "user_achievements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    achievement_id = Column(Integer, ForeignKey("achievements.id", ondelete="CASCADE"), nullable=False)
    unlocked_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="user_achievements")
    achievement = relationship("Achievement", back_populates="user_achievements")


class DailyQuest(Base):
    __tablename__ = "daily_quests"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(100), unique=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(String(255), nullable=False)
    quest_type = Column(String(50), nullable=False) # focus_session, assignment, subject_study, wellbeing
    target_count = Column(Integer, default=1)
    xp_reward = Column(Integer, default=50)

    progress_records = relationship("UserQuestProgress", back_populates="quest", cascade="all, delete-orphan")


class UserQuestProgress(Base):
    __tablename__ = "user_quest_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    quest_id = Column(Integer, ForeignKey("daily_quests.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, default=date.today, index=True)
    current_count = Column(Integer, default=0)
    is_completed = Column(Boolean, default=False)
    claimed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="quest_progress")
    quest = relationship("DailyQuest", back_populates="progress_records")
