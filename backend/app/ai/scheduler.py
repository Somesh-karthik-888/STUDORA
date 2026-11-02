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

def get_task_remaining_duration(task: Task) -> int:
    """
    Computes remaining focus minutes needed for a task.
    Accounts for task.estimated_duration, completed focus study sessions,
    and self-reported progress percentage.
    """
    if (getattr(task, 'progress', 0) or 0) >= 100 or (getattr(task, 'status', '') or '').lower() == "completed":
        return 0

    total_est = getattr(task, 'estimated_duration', None)
    if total_est is None or total_est <= 0:
        total_est = 60

    # Deduct duration of completed focus sessions
    completed_session_mins = 0
    sessions = getattr(task, 'sessions', None)
    if sessions:
        completed_session_mins = sum(
            getattr(s, 'duration_minutes', 0) or 0
            for s in sessions
            if getattr(s, 'session_type', 'focus') == 'focus'
        )

    # Deduct progress percentage if greater
    prog = getattr(task, 'progress', 0) or 0
    progress_mins = int(round(total_est * (prog / 100.0)))
    completed_mins = max(completed_session_mins, progress_mins)

    return max(0, total_est - completed_mins)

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
    
    Guarantees:
    - Multiple sessions for one task allowed when splitting is necessary.
    - Sum of scheduled focus minutes never exceeds task's remaining estimated duration.
    - Completed tasks are excluded.
    - Breaks are not counted toward task duration or study capacity.
    - Remaining duration accounts for completed focus sessions and progress.
    - No task is accidentally duplicated beyond its remaining duration.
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

    # Filter unfinished tasks: completed tasks are strictly excluded
    pending_tasks = [
        t for t in tasks 
        if (getattr(t, 'progress', 0) or 0) < 100 and (getattr(t, 'status', '') or '').lower() != "completed"
    ]

    # Calculate priorities for each pending task
    for t in pending_tasks:
        t.calculated_priority = calculate_task_priority(t, target_date)

    # Calculate remaining duration for each pending task
    task_remaining: dict = {}
    for t in pending_tasks:
        rem = get_task_remaining_duration(t)
        if rem > 0:
            task_remaining[t] = rem

    # Only tasks that actually require remaining study time are eligible
    eligible_tasks = [t for t in pending_tasks if task_remaining.get(t, 0) > 0]

    # Sort tasks according to state strategy:
    if state == "STRAINED":
        # Under strain, sort by urgency first to avoid overdue crisis, then priority
        eligible_tasks.sort(key=lambda x: (getattr(x, 'urgency', 5) or 5, x.calculated_priority), reverse=True)
    elif state == "ENERGISED":
        # When energised, tackle highest difficulty and highest priority tasks first
        eligible_tasks.sort(key=lambda x: (getattr(x, 'difficulty', 5) or 5, x.calculated_priority), reverse=True)
    else:
        # Balanced sort: priority first
        eligible_tasks.sort(key=lambda x: x.calculated_priority, reverse=True)

    # Generate non-overlapping time blocks
    schedule_items: List[ScheduleItem] = []
    
    # Parse initial start time
    try:
        current_time = datetime.strptime(start_time_str, "%H:%M")
    except Exception:
        current_time = datetime.strptime("09:00", "%H:%M")

    scheduled_study_minutes = 0
    total_break_minutes = 0
    min_session_minutes = 5  # Minimum focus block size (allows scheduling final wrap-up chunks)

    if not eligible_tasks:
        # No pending tasks with remaining work: create a light revision & planning block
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
        # Round-robin allocation loop across eligible tasks
        # Allows splitting large tasks across sessions while ensuring:
        # 1. No task is scheduled beyond its remaining duration.
        # 2. Other pending tasks are not starved.
        # 3. Daily capacity is strictly respected.
        while scheduled_study_minutes + min_session_minutes <= capacity_minutes:
            allocated_in_round = False

            for current_task in eligible_tasks:
                task_rem = task_remaining.get(current_task, 0)
                if task_rem <= 0:
                    continue

                remaining_capacity = capacity_minutes - scheduled_study_minutes
                if remaining_capacity < min_session_minutes:
                    break

                # Allocate focus time: at most session_minutes, at most task's remaining duration,
                # and at most remaining daily capacity
                block_duration = min(session_minutes, task_rem, remaining_capacity)
                if block_duration < min_session_minutes:
                    continue

                # Format reason with full details
                subj_name = current_task.subject.name if (getattr(current_task, 'subject', None) and hasattr(current_task.subject, 'name')) else "General"
                task_type_str = (getattr(current_task, 'task_type', '') or "study").capitalize()
                due_str = str(current_task.due_date) if getattr(current_task, 'due_date', None) else "No deadline"
                priority_val = getattr(current_task, 'calculated_priority', 0.5)

                reason = (
                    f"{subj_name}: {task_type_str} (Priority: {priority_val:.2f}, "
                    f"Diff: {current_task.difficulty or 5}/10, Due: {due_str})"
                )
                if state == "STRAINED":
                    reason += " - Paced short session to manage fatigue."
                elif state == "ENERGISED":
                    reason += " - Optimal deep focus session."

                end_time = current_time + timedelta(minutes=block_duration)
                study_item = ScheduleItem(
                    task_id=current_task.id,
                    title=f"{current_task.title} ({block_duration}m)",
                    start_time=current_time.strftime("%H:%M"),
                    end_time=end_time.strftime("%H:%M"),
                    duration_minutes=block_duration,
                    is_break=False,
                    reason=reason
                )
                schedule_items.append(study_item)
                scheduled_study_minutes += block_duration
                current_time = end_time

                # Update remaining duration for this task
                task_remaining[current_task] = task_rem - block_duration
                allocated_in_round = True

                # Add restorative break if more work remains and capacity allows another block
                more_work_needed = any(task_remaining.get(t, 0) > 0 for t in eligible_tasks)
                has_capacity_left = (capacity_minutes - scheduled_study_minutes) >= min_session_minutes

                if more_work_needed and has_capacity_left:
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

            if not allocated_in_round:
                break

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
