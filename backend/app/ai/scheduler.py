from datetime import date, datetime, timedelta
from typing import List, Tuple, Optional
from app.core.config import settings
from app.database.models import Task, WellbeingRecord, StudySchedule, ScheduleItem

def calculate_task_priority(
    task: Task, 
    target_date: date,
    alpha: float = settings.ALPHA_URGENCY,
    beta: float = settings.BETA_DIFFICULTY,
    gamma: float = settings.GAMMA_GRADE,
    delta: float = settings.DELTA_PROGRESS_GAP
) -> float:
    """
    Priority Formula:
    Priority = αU + βD + γG + δPG
    Where:
      U = urgency (0 to 1, calculated from deadline & user rating)
      D = difficulty (1-10 normalized to 0.1-1.0)
      G = grade weight (1-10 normalized to 0.1-1.0)
      PG = progress gap (0 to 1 = (100 - progress) / 100)
    """
    # 1. Urgency calculation
    days_remaining = (task.due_date - target_date).days if task.due_date else 7
    if days_remaining < 0:
        deadline_factor = 1.0  # Overdue
    elif days_remaining == 0:
        deadline_factor = 1.0  # Due today
    elif days_remaining <= 1:
        deadline_factor = 0.95
    elif days_remaining <= 3:
        deadline_factor = 0.85
    elif days_remaining <= 7:
        deadline_factor = 0.65
    elif days_remaining <= 14:
        deadline_factor = 0.40
    else:
        deadline_factor = max(0.15, 1.0 / (days_remaining / 3.0))

    user_urgency = (task.urgency or 5) / 10.0
    u = (0.60 * deadline_factor) + (0.40 * user_urgency)

    # 2. Difficulty calculation
    d = min(1.0, max(0.1, (task.difficulty or 5) / 10.0))

    # 3. Grade Weight calculation
    g = min(1.0, max(0.1, (task.grade_weight or 5) / 10.0))

    # 4. Progress Gap calculation
    pg = max(0.0, min(1.0, (100 - (task.progress or 0)) / 100.0))

    priority = (alpha * u) + (beta * d) + (gamma * g) + (delta * pg)
    return round(priority, 4)

def evaluate_wellbeing(wellbeing: Optional[WellbeingRecord]) -> Tuple[str, float, str]:
    """
    Evaluates student wellbeing to determine:
    1. Wellbeing State: ENERGISED | BALANCED | STRAINED
    2. Wellbeing Factor: 0.0 - 1.0 (used in Daily Study Capacity)
    3. State Rationale description
    """
    if not wellbeing:
        # Default balanced assumption if no check-in exists yet
        return "BALANCED", settings.WELLBEING_FACTOR_BALANCED, "No recent wellbeing check-in. Standard balanced schedule applied."

    sleep_ratio = min(1.0, wellbeing.sleep_hours / 8.0)
    stress_inverted = max(0.0, (10 - wellbeing.stress_level) / 9.0)
    energy_ratio = max(0.1, wellbeing.energy_level / 10.0)

    # Weighted wellbeing score: 35% sleep, 35% stress reduction, 30% energy
    wellbeing_score = (sleep_ratio * 35.0) + (stress_inverted * 35.0) + (energy_ratio * 30.0)

    if wellbeing_score >= 75.0:
        state = "ENERGISED"
        factor = settings.WELLBEING_FACTOR_ENERGISED
        rationale = (
            f"Energised state detected (Sleep: {wellbeing.sleep_hours}h, Stress: {wellbeing.stress_level}/10, "
            f"Energy: {wellbeing.energy_level}/10). Study capacity boosted to {int(factor*100)}%. "
            f"Challenging deep-work sessions placed first."
        )
    elif wellbeing_score >= 45.0:
        state = "BALANCED"
        factor = settings.WELLBEING_FACTOR_BALANCED
        rationale = (
            f"Balanced state detected (Sleep: {wellbeing.sleep_hours}h, Stress: {wellbeing.stress_level}/10, "
            f"Energy: {wellbeing.energy_level}/10). Study capacity paced at {int(factor*100)}% with regular breaks."
        )
    else:
        state = "STRAINED"
        factor = settings.WELLBEING_FACTOR_STRAINED
        rationale = (
            f"Strained state detected (Sleep: {wellbeing.sleep_hours}h, Stress: {wellbeing.stress_level}/10, "
            f"Energy: {wellbeing.energy_level}/10). Study capacity reduced to {int(factor*100)}% to prevent burnout. "
            f"Prioritizing urgent deadlines and inserting restorative breaks."
        )

    return state, factor, rationale

def generate_smart_schedule(
    tasks: List[Task],
    wellbeing: Optional[WellbeingRecord],
    available_hours: float,
    target_date: date,
    start_time_str: str = "09:00"
) -> Tuple[StudySchedule, List[ScheduleItem]]:
    """
    Core AI Scheduling Engine.
    Respects student time capacity, avoids overlaps, adds restorative breaks,
    and applies adaptive pacing according to the student's wellbeing state.
    """
    state, factor, rationale = evaluate_wellbeing(wellbeing)

    # Daily Study Capacity = Available Free Hours × Wellbeing Factor
    capacity_minutes = int(available_hours * factor * 60)
    
    # Configure session block & break parameters based on wellbeing state
    if state == "ENERGISED":
        session_minutes = 45
        break_minutes = 10
    elif state == "BALANCED":
        session_minutes = 35
        break_minutes = 10
    else: # STRAINED
        session_minutes = 25
        break_minutes = 15

    # Filter unfinished tasks
    pending_tasks = [t for t in tasks if (t.progress or 0) < 100 and t.status != "completed"]

    # Calculate priorities for each task
    for t in pending_tasks:
        t.calculated_priority = calculate_task_priority(t, target_date)

    # Sort tasks according to state strategy:
    if state == "STRAINED":
        # Under strain, sort by urgency first to avoid overdue crisis, defer high difficulty non-urgent tasks
        pending_tasks.sort(key=lambda x: (x.urgency, x.calculated_priority), reverse=True)
    elif state == "ENERGISED":
        # When energised, tackle highest difficulty and highest priority tasks first
        pending_tasks.sort(key=lambda x: (x.difficulty, x.calculated_priority), reverse=True)
    else:
        # Balanced sort
        pending_tasks.sort(key=lambda x: x.calculated_priority, reverse=True)

    # Generate non-overlapping time blocks
    schedule_items: List[ScheduleItem] = []
    
    # Parse initial start time
    try:
        current_time = datetime.strptime(start_time_str, "%H:%M")
    except Exception:
        current_time = datetime.strptime("09:00", "%H:%M")

    scheduled_study_minutes = 0
    total_break_minutes = 0
    task_index = 0

    if not pending_tasks:
        # No pending tasks: create a light revision & planning block
        end_time = current_time + timedelta(minutes=30)
        item = ScheduleItem(
            title="Academic Review & Planning",
            start_time=current_time.strftime("%H:%M"),
            end_time=end_time.strftime("%H:%M"),
            duration_minutes=30,
            is_break=False,
            reason="All current assignments completed! Recommended light review of upcoming coursework."
        )
        schedule_items.append(item)
        scheduled_study_minutes = 30
    else:
        while scheduled_study_minutes + session_minutes <= capacity_minutes and task_index < len(pending_tasks) * 2:
            current_task = pending_tasks[task_index % len(pending_tasks)]
            
            # Format reason
            subj_name = current_task.subject.name if current_task.subject else "General"
            task_type_str = (current_task.task_type or "study").capitalize()
            reason = (
                f"{subj_name}: {task_type_str} (Priority: {current_task.calculated_priority:.2f}, "
                f"Diff: {current_task.difficulty or 5}/10, Due: {current_task.due_date})"
            )
            if state == "STRAINED":
                reason += " - Paced short session to manage fatigue."
            elif state == "ENERGISED":
                reason += " - Optimal deep focus session."

            # Add study session item
            end_time = current_time + timedelta(minutes=session_minutes)
            study_item = ScheduleItem(
                task_id=current_task.id,
                title=f"{current_task.title} ({session_minutes}m)",
                start_time=current_time.strftime("%H:%M"),
                end_time=end_time.strftime("%H:%M"),
                duration_minutes=session_minutes,
                is_break=False,
                reason=reason
            )
            schedule_items.append(study_item)
            scheduled_study_minutes += session_minutes
            current_time = end_time

            # Add restorative break if more study capacity remains
            if scheduled_study_minutes + session_minutes <= capacity_minutes:
                break_end = current_time + timedelta(minutes=break_minutes)
                break_reason = (
                    "Hydration, stretching & cognitive recovery" if state != "STRAINED" 
                    else "Restorative breathing & mental destressing break"
                )
                break_item = ScheduleItem(
                    task_id=None,
                    title="Healthy Wellbeing Break",
                    start_time=current_time.strftime("%H:%M"),
                    end_time=break_end.strftime("%H:%M"),
                    duration_minutes=break_minutes,
                    is_break=True,
                    reason=break_reason
                )
                schedule_items.append(break_item)
                total_break_minutes += break_minutes
                current_time = break_end

            task_index += 1

    # Create parent StudySchedule
    schedule = StudySchedule(
        target_date=target_date,
        wellbeing_state=state,
        wellbeing_factor=round(factor, 2),
        total_study_minutes=scheduled_study_minutes,
        total_break_minutes=total_break_minutes,
        rationale=rationale,
        status="active"
    )

    return schedule, schedule_items
