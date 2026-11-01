from datetime import date, datetime, timedelta
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.config import settings
from app.database.models import (
    User, UserGameProfile, XPTransaction, DailyQuest, 
    UserQuestProgress, Achievement, UserAchievement, StudySession, Task
)

STANDARD_ACHIEVEMENTS = [
    {
        "code": "FIRST_MISSION",
        "name": "First Mission",
        "description": "Completed your first focus study session in STUDORA.",
        "icon": "Target",
        "category": "milestone",
        "xp_reward": 50
    },
    {
        "code": "FOCUS_MASTER",
        "name": "Focus Master",
        "description": "Completed 5 focused study sessions without interruption.",
        "icon": "Zap",
        "category": "focus",
        "xp_reward": 100
    },
    {
        "code": "SEVEN_DAY_STREAK",
        "name": "Seven-Day Streak",
        "description": "Active study streak maintained for 7 consecutive days.",
        "icon": "Flame",
        "category": "consistency",
        "xp_reward": 200
    },
    {
        "code": "BALANCED_LEARNER",
        "name": "Balanced Learner",
        "description": "Submitted wellbeing check-ins and maintained healthy rest breaks.",
        "icon": "HeartHandshake",
        "category": "wellbeing",
        "xp_reward": 100
    },
    {
        "code": "ASSIGNMENT_CHAMPION",
        "name": "Assignment Champion",
        "description": "Successfully completed 3 academic assignments.",
        "icon": "Trophy",
        "category": "academic",
        "xp_reward": 150
    }
]

STANDARD_QUESTS = [
    {
        "code": "QUEST_FOCUS_TWO",
        "title": "Dual Focus Sprint",
        "description": "Complete 2 focus timer sessions today.",
        "quest_type": "focus_session",
        "target_count": 2,
        "xp_reward": 60
    },
    {
        "code": "QUEST_FINISH_ASSIGNMENT",
        "title": "Assignment Finisher",
        "description": "Complete at least 1 pending academic assignment or study task.",
        "quest_type": "assignment",
        "target_count": 1,
        "xp_reward": 75
    },
    {
        "code": "QUEST_STUDY_SUBJECT",
        "title": "Core Subject Mastery",
        "description": "Log study time for one of your core enrolled subjects.",
        "quest_type": "subject_study",
        "target_count": 1,
        "xp_reward": 45
    },
    {
        "code": "QUEST_WELLBEING_CHECKIN",
        "title": "Mind & Body Check-in",
        "description": "Submit today's wellbeing check-in (sleep, stress & energy).",
        "quest_type": "wellbeing",
        "target_count": 1,
        "xp_reward": 40
    }
]

def init_global_gamification_definitions(db: Session):
    """Seed standard achievements and daily quests if they do not exist."""
    for ach in STANDARD_ACHIEVEMENTS:
        existing = db.query(Achievement).filter(Achievement.code == ach["code"]).first()
        if not existing:
            db.add(Achievement(**ach))

    for q in STANDARD_QUESTS:
        existing = db.query(DailyQuest).filter(DailyQuest.code == q["code"]).first()
        if not existing:
            db.add(DailyQuest(**q))
    db.commit()

def get_or_create_game_profile(db: Session, user_id: int) -> UserGameProfile:
    profile = db.query(UserGameProfile).filter(UserGameProfile.user_id == user_id).first()
    if not profile:
        profile = UserGameProfile(
            user_id=user_id,
            total_xp=0,
            current_level=1,
            current_streak=1,
            longest_streak=1,
            last_active_date=date.today(),
            trees_grown=0,
            avatar_state="BALANCED"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

def update_streak_and_activity(db: Session, profile: UserGameProfile):
    today = date.today()
    if profile.last_active_date:
        diff = (today - profile.last_active_date).days
        if diff == 1:
            profile.current_streak += 1
            if profile.current_streak > profile.longest_streak:
                profile.longest_streak = profile.current_streak
        elif diff > 1:
            profile.current_streak = 1
    else:
        profile.current_streak = 1
    profile.last_active_date = today
    db.commit()

def get_today_xp_sum(db: Session, user_id: int) -> int:
    today_start = datetime.combine(date.today(), datetime.min.time())
    result = db.query(func.sum(XPTransaction.amount)).filter(
        XPTransaction.user_id == user_id,
        XPTransaction.created_at >= today_start
    ).scalar()
    return int(result or 0)

def award_xp(db: Session, user_id: int, amount: int, source: str, description: str) -> Dict[str, Any]:
    """
    Awards XP while enforcing the daily XP cap to promote healthy balance.
    Recalculates student level and checks for milestone unlocks.
    """
    profile = get_or_create_game_profile(db, user_id)
    update_streak_and_activity(db, profile)

    today_xp = get_today_xp_sum(db, user_id)
    allowed_xp = max(0, min(amount, settings.DAILY_XP_CAP - today_xp))

    if allowed_xp <= 0:
        return {
            "awarded": 0,
            "total_xp": profile.total_xp,
            "level": profile.current_level,
            "message": "Daily XP cap reached (500 XP). Rest and recharge!"
        }

    tx = XPTransaction(
        user_id=user_id,
        amount=allowed_xp,
        source=source,
        description=description
    )
    db.add(tx)

    profile.total_xp += allowed_xp
    # Level progression formula: 200 XP per level
    new_level = max(1, 1 + (profile.total_xp // 200))
    leveled_up = new_level > profile.current_level
    profile.current_level = new_level

    db.commit()
    db.refresh(profile)

    # Check for unlocked badges
    check_achievements(db, user_id)

    return {
        "awarded": allowed_xp,
        "total_xp": profile.total_xp,
        "level": profile.current_level,
        "leveled_up": leveled_up,
        "message": f"+{allowed_xp} XP earned from {description}!"
    }

def check_achievements(db: Session, user_id: int):
    """Checks and unlocks earned badges."""
    profile = get_or_create_game_profile(db, user_id)
    sessions_count = db.query(StudySession).filter(StudySession.user_id == user_id).count()
    completed_tasks_count = db.query(Task).filter(Task.user_id == user_id, Task.status == "completed").count()

    def grant(code: str):
        ach = db.query(Achievement).filter(Achievement.code == code).first()
        if ach:
            exists = db.query(UserAchievement).filter(
                UserAchievement.user_id == user_id,
                UserAchievement.achievement_id == ach.id
            ).first()
            if not exists:
                user_ach = UserAchievement(user_id=user_id, achievement_id=ach.id)
                db.add(user_ach)
                db.commit()
                # Award achievement bonus XP
                award_xp(db, user_id, ach.xp_reward, "achievement", f"Achievement unlocked: {ach.name}")

    if sessions_count >= 1:
        grant("FIRST_MISSION")
    if sessions_count >= 5:
        grant("FOCUS_MASTER")
    if profile.current_streak >= 7:
        grant("SEVEN_DAY_STREAK")
    if completed_tasks_count >= 3:
        grant("ASSIGNMENT_CHAMPION")

def get_or_create_daily_quests(db: Session, user_id: int) -> List[Dict[str, Any]]:
    """Retrieves or initializes today's daily quest progress."""
    init_global_gamification_definitions(db)
    today = date.today()
    quests = db.query(DailyQuest).all()
    results = []

    for q in quests:
        prog = db.query(UserQuestProgress).filter(
            UserQuestProgress.user_id == user_id,
            UserQuestProgress.quest_id == q.id,
            UserQuestProgress.date == today
        ).first()

        if not prog:
            prog = UserQuestProgress(
                user_id=user_id,
                quest_id=q.id,
                date=today,
                current_count=0,
                is_completed=False
            )
            db.add(prog)
            db.commit()
            db.refresh(prog)

        can_claim = (prog.current_count >= q.target_count) and not prog.is_completed

        results.append({
            "id": q.id,
            "code": q.code,
            "title": q.title,
            "description": q.description,
            "quest_type": q.quest_type,
            "target_count": q.target_count,
            "current_count": prog.current_count,
            "is_completed": prog.is_completed,
            "xp_reward": q.xp_reward,
            "can_claim": can_claim
        })

    return results

def increment_quest_progress(db: Session, user_id: int, quest_type: str, increment: int = 1):
    """Increments matching quests for today."""
    today = date.today()
    quests = db.query(DailyQuest).filter(DailyQuest.quest_type == quest_type).all()
    for q in quests:
        prog = db.query(UserQuestProgress).filter(
            UserQuestProgress.user_id == user_id,
            UserQuestProgress.quest_id == q.id,
            UserQuestProgress.date == today
        ).first()
        if prog and not prog.is_completed:
            prog.current_count = min(q.target_count, prog.current_count + increment)
    db.commit()

def claim_quest_reward(db: Session, user_id: int, quest_id: int) -> Dict[str, Any]:
    today = date.today()
    quest = db.query(DailyQuest).filter(DailyQuest.id == quest_id).first()
    if not quest:
        return {"success": False, "message": "Quest not found"}

    prog = db.query(UserQuestProgress).filter(
        UserQuestProgress.user_id == user_id,
        UserQuestProgress.quest_id == quest_id,
        UserQuestProgress.date == today
    ).first()

    if not prog:
        return {"success": False, "message": "Quest progress not found"}
    if prog.is_completed:
        return {"success": False, "message": "Reward already claimed today"}
    if prog.current_count < quest.target_count:
        return {"success": False, "message": "Quest objective not yet completed"}

    prog.is_completed = True
    prog.claimed_at = datetime.utcnow()
    db.commit()

    xp_result = award_xp(db, user_id, quest.xp_reward, "quest", f"Completed Quest: {quest.title}")
    return {"success": True, "xp": xp_result, "message": f"Claimed {quest.xp_reward} XP!"}
