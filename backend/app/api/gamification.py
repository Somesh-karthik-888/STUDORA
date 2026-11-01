from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.database.models import User, Achievement, UserAchievement
from app.schemas.schemas import GameProfileResponse, QuestResponse, AchievementResponse
from app.api.deps import get_current_user
from app.services.gamification_service import (
    get_or_create_game_profile, get_today_xp_sum, 
    get_or_create_daily_quests, claim_quest_reward, 
    init_global_gamification_definitions
)
from app.core.config import settings

router = APIRouter(prefix="/game", tags=["StudyQuest Gamification"])

@router.get("/profile", response_model=GameProfileResponse)
def get_user_game_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = get_or_create_game_profile(db, current_user.id)
    today_xp = get_today_xp_sum(db, current_user.id)

    # Calculate level metrics: 200 XP per level
    level_xp_bracket = 200
    current_level_base = (profile.current_level - 1) * level_xp_bracket
    next_level_target = profile.current_level * level_xp_bracket
    xp_in_level = max(0, profile.total_xp - current_level_base)
    progress_pct = min(100.0, round((xp_in_level / float(level_xp_bracket)) * 100.0, 1))

    # Fetch user's achievements
    achievements = db.query(Achievement).all()
    user_achs = {ua.achievement_id: ua.unlocked_at for ua in current_user.user_achievements}
    
    badge_list = []
    for a in achievements:
        badge_list.append({
            "id": a.id,
            "code": a.code,
            "name": a.name,
            "description": a.description,
            "icon": a.icon,
            "category": a.category,
            "xp_reward": a.xp_reward,
            "is_unlocked": a.id in user_achs,
            "unlocked_at": user_achs.get(a.id)
        })

    return {
        "total_xp": profile.total_xp,
        "current_level": profile.current_level,
        "next_level_xp": next_level_target,
        "current_level_progress_xp": xp_in_level,
        "level_progress_percentage": progress_pct,
        "current_streak": profile.current_streak,
        "longest_streak": profile.longest_streak,
        "trees_grown": profile.trees_grown or 0,
        "avatar_state": profile.avatar_state or "BALANCED",
        "daily_xp_today": today_xp,
        "daily_xp_cap": settings.DAILY_XP_CAP,
        "recent_badges": badge_list
    }

@router.get("/quests", response_model=List[QuestResponse])
def get_daily_quests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_or_create_daily_quests(db, current_user.id)

@router.post("/quests/{quest_id}/complete")
def complete_quest(
    quest_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    res = claim_quest_reward(db, current_user.id, quest_id)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res

@router.get("/achievements", response_model=List[AchievementResponse])
def get_all_achievements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    init_global_gamification_definitions(db)
    all_ach = db.query(Achievement).all()
    user_achs = {ua.achievement_id: ua.unlocked_at for ua in current_user.user_achievements}

    return [
        {
            "id": a.id,
            "code": a.code,
            "name": a.name,
            "description": a.description,
            "icon": a.icon,
            "category": a.category,
            "xp_reward": a.xp_reward,
            "is_unlocked": a.id in user_achs,
            "unlocked_at": user_achs.get(a.id)
        }
        for a in all_ach
    ]

@router.post("/grow-tree")
def grow_focus_tree(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = get_or_create_game_profile(db, current_user.id)
    profile.trees_grown += 1
    db.commit()
    return {"trees_grown": profile.trees_grown, "message": "A flourishing tree was added to your Focus Forest!"}
