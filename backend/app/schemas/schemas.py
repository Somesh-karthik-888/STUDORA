from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, ConfigDict

# ----------------- Auth Schemas -----------------
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2)
    college: Optional[str] = "Engineering Institute"
    course: Optional[str] = "B.Tech Computer Science"
    academic_year: Optional[str] = "Third Year"
    semester: Optional[str] = "Semester 6"
    daily_free_hours: Optional[float] = 4.0

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    email: str
    full_name: str

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    exp: Optional[int] = None

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    full_name: str
    created_at: datetime

# ----------------- Student Profile Schemas -----------------
class ProfileUpdate(BaseModel):
    college: Optional[str] = None
    course: Optional[str] = None
    academic_year: Optional[str] = None
    semester: Optional[str] = None
    daily_free_hours: Optional[float] = Field(None, ge=1.0, le=16.0)
    learning_preferences: Optional[str] = None
    academic_goals: Optional[str] = None

class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    full_name: str
    email: str
    college: str
    course: str
    academic_year: str
    semester: str
    daily_free_hours: float
    learning_preferences: str
    academic_goals: str

# ----------------- Subject Schemas -----------------
class SubjectCreate(BaseModel):
    name: str = Field(..., min_length=2)
    code: Optional[str] = None
    color: Optional[str] = "#8B5CF6"
    credit_hours: Optional[int] = 3
    instructor: Optional[str] = None

class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    color: Optional[str] = None
    credit_hours: Optional[int] = None
    instructor: Optional[str] = None

class SubjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    name: str
    code: Optional[str] = None
    color: str
    credit_hours: int
    instructor: Optional[str] = None
    created_at: datetime
    task_count: Optional[int] = 0
    total_units: Optional[int] = 0
    total_topics: Optional[int] = 0
    completed_topics: Optional[int] = 0
    syllabus_progress_percentage: Optional[float] = 0.0

# ----------------- Syllabus Schemas -----------------
class SyllabusTopicCreate(BaseModel):
    title: str = Field(..., min_length=2)
    estimated_hours: Optional[float] = 1.0
    order_index: Optional[int] = 0

class SyllabusTopicUpdate(BaseModel):
    title: Optional[str] = None
    estimated_hours: Optional[float] = None
    is_completed: Optional[bool] = None
    order_index: Optional[int] = None

class SyllabusTopicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    unit_id: int
    title: str
    estimated_hours: float
    is_completed: bool
    completed_at: Optional[datetime] = None
    order_index: int
    created_at: datetime

class SyllabusUnitCreate(BaseModel):
    unit_number: Optional[int] = 1
    title: str = Field(..., min_length=2)
    description: Optional[str] = None

class SyllabusUnitUpdate(BaseModel):
    unit_number: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None

class SyllabusUnitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    subject_id: int
    unit_number: int
    title: str
    description: Optional[str] = None
    created_at: datetime
    topics: List[SyllabusTopicResponse] = []
    total_topics: Optional[int] = 0
    completed_topics: Optional[int] = 0
    progress_percentage: Optional[float] = 0.0

# ----------------- Task Schemas -----------------
class TaskCreate(BaseModel):
    title: str = Field(..., min_length=2)
    description: Optional[str] = ""
    subject_id: Optional[int] = None
    task_type: str = "assignment"  # assignment, exam_prep, revision, coursework, project
    due_date: date
    difficulty: int = Field(5, ge=1, le=10)
    urgency: int = Field(5, ge=1, le=10)
    grade_weight: int = Field(5, ge=1, le=10)
    estimated_duration: int = Field(60, ge=15, le=480) # minutes
    progress: int = Field(0, ge=0, le=100)
    status: str = "pending" # pending, in_progress, completed

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    subject_id: Optional[int] = None
    task_type: Optional[str] = None
    due_date: Optional[date] = None
    difficulty: Optional[int] = Field(None, ge=1, le=10)
    urgency: Optional[int] = Field(None, ge=1, le=10)
    grade_weight: Optional[int] = Field(None, ge=1, le=10)
    estimated_duration: Optional[int] = Field(None, ge=15, le=480)
    progress: Optional[int] = Field(None, ge=0, le=100)
    status: Optional[str] = None

class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    subject_id: Optional[int]
    subject_name: Optional[str] = None
    subject_color: Optional[str] = None
    title: str
    description: Optional[str]
    task_type: str
    due_date: date
    difficulty: int
    urgency: int
    grade_weight: int
    estimated_duration: int
    progress: int
    status: str
    calculated_priority: float
    created_at: datetime

class SubjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    name: str
    code: Optional[str] = None
    color: str
    credit_hours: int
    instructor: Optional[str] = None
    created_at: datetime
    task_count: int = 0
    total_units: int = 0
    total_topics: int = 0
    completed_topics: int = 0
    remaining_topics: int = 0
    syllabus_progress_percentage: float = 0.0
    enrolled_tasks: List[TaskResponse] = []
    syllabus_units: List[SyllabusUnitResponse] = []

# ----------------- Wellbeing Schemas -----------------
class WellbeingCreate(BaseModel):
    sleep_hours: float = Field(..., ge=0.0, le=24.0)
    stress_level: int = Field(..., ge=1, le=10)
    energy_level: int = Field(..., ge=1, le=10)
    mood: Optional[str] = "calm"
    notes: Optional[str] = None
    target_date: Optional[date] = None

class WellbeingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    date: date
    sleep_hours: float
    stress_level: int
    energy_level: int
    mood: str
    wellbeing_factor: float
    wellbeing_state: str
    notes: Optional[str]
    created_at: datetime

# ----------------- AI Schedule Schemas -----------------
class ScheduleItemResponse(BaseModel):
    id: Optional[int] = None
    task_id: Optional[int] = None
    title: str
    subject_name: Optional[str] = None
    subject_color: Optional[str] = None
    priority: Optional[float] = None
    due_date: Optional[str] = None
    start_time: str
    end_time: str
    duration_minutes: int
    is_break: bool
    reason: Optional[str]
    is_completed: bool = False

class ScheduleResponse(BaseModel):
    id: Optional[int] = None
    user_id: int
    generated_date: date
    target_date: date
    wellbeing_state: str
    wellbeing_factor: float
    total_study_minutes: int
    total_break_minutes: int
    rationale: str
    status: str
    items: List[ScheduleItemResponse] = []

class ScheduleGenerateRequest(BaseModel):
    target_date: Optional[date] = None
    override_available_hours: Optional[float] = None
    force_regenerate: bool = False

# ----------------- Focus Timer & Study Session Schemas -----------------
class SessionCreate(BaseModel):
    task_id: Optional[int] = None
    duration_minutes: int = Field(25, ge=1, le=180)
    session_type: str = "focus" # focus, short_break, long_break

class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    task_id: Optional[int]
    start_time: datetime
    end_time: Optional[datetime]
    duration_minutes: int
    session_type: str
    xp_earned: int
    created_at: datetime

class TaskFeedbackCreate(BaseModel):
    task_id: int
    session_id: Optional[int] = None
    completion_status: str = "partial" # completed, partial, not_completed
    difficulty_experienced: int = Field(5, ge=1, le=10)
    focus_rating: int = Field(4, ge=1, le=5)
    current_mood: Optional[str] = "focused"
    comments: Optional[str] = ""
    progress_increment: Optional[int] = Field(25, ge=0, le=100)

class TaskFeedbackResponse(BaseModel):
    id: int
    task_id: int
    session_id: Optional[int]
    completion_status: str
    difficulty_experienced: int
    focus_rating: int
    current_mood: str
    comments: Optional[str]
    progress_increment: int
    created_at: datetime
    adaptation_summary: Optional[str] = None

# ----------------- Gamification Schemas -----------------
class QuestResponse(BaseModel):
    id: int
    code: str
    title: str
    description: str
    quest_type: str
    target_count: int
    current_count: int
    is_completed: bool
    xp_reward: int
    can_claim: bool

class AchievementResponse(BaseModel):
    id: int
    code: str
    name: str
    description: str
    icon: str
    category: str
    xp_reward: int
    is_unlocked: bool
    unlocked_at: Optional[datetime] = None

class GameProfileResponse(BaseModel):
    total_xp: int
    current_level: int
    next_level_xp: int
    current_level_progress_xp: int
    level_progress_percentage: float
    current_streak: int
    longest_streak: int
    trees_grown: int
    avatar_state: str
    daily_xp_today: int
    daily_xp_cap: int
    recent_badges: List[AchievementResponse] = []

# ----------------- KNN Recommender Schemas -----------------
class KNNRecommendationResponse(BaseModel):
    recommended_focus_duration: int
    recommended_break_duration: int
    focus_intervals_count: int
    wellbeing_state: str
    model_type: str = "K-Nearest Neighbors (demo model)"
    nearest_neighbors_count: int
    explanation: str

# ----------------- Analytics Schemas -----------------
class AnalyticsOverview(BaseModel):
    total_subjects: int
    total_assignments: int
    total_exams: int
    completed_tasks: int
    pending_tasks: int
    upcoming_deadlines_7days: int
    completion_rate_percentage: float
    total_study_minutes_all_time: int
    weekly_study_minutes: int
    study_consistency_percentage: float
    total_xp: int
    current_level: int
    current_streak: int
    trees_grown: int

class DailyStudyPoint(BaseModel):
    day: str
    date: str
    focus_minutes: int
    break_minutes: int

class WellbeingTrendPoint(BaseModel):
    date: str
    day: str
    sleep_hours: float
    stress_level: int
    energy_level: int
    wellbeing_factor: float
    wellbeing_state: str
