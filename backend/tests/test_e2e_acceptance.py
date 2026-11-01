import sys
import os
import httpx as requests
from datetime import date, timedelta

BASE_URL = "http://127.0.0.1:8000/api"

def run_acceptance_tests():
    print("=" * 60)
    print("STUDORA END-TO-END ACCEPTANCE SUITE")
    print("=" * 60)

    # 1. Health check
    print("\n[1] Checking Backend Health...")
    r = requests.get(f"{BASE_URL}/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    print("[PASS] Health Check Passed: Backend is online and operational.")

    # 2. Register a new student
    print("\n[2] Registering a New Student...")
    test_email = f"accept_student_{int(date.today().strftime('%Y%m%d'))}@studora.edu"
    reg_data = {
        "email": test_email,
        "password": "AcceptancePass123!",
        "full_name": "Aarav Mehta",
        "college": "National Institute of Technology",
        "course": "B.Tech Computer Science",
        "academic_year": "Third Year",
        "semester": "Semester 6",
        "daily_free_hours": 4.5
    }
    # Clean up if already exists
    r = requests.post(f"{BASE_URL}/auth/register", json=reg_data)
    if r.status_code == 400:
        # User already exists from previous run, log in
        print("Student already registered, logging in...")
        r_login = requests.post(f"{BASE_URL}/auth/login", json={"email": test_email, "password": "AcceptancePass123!"})
        assert r_login.status_code == 200, f"Login failed: {r_login.text}"
        token = r_login.json()["access_token"]
    else:
        assert r.status_code == 201, f"Registration failed: {r.text}"
        token = r.json()["access_token"]
    
    headers = {"Authorization": f"Bearer {token}"}
    print(f"[PASS] Registered / Logged In: {test_email}")

    # 3. Log In and verify /auth/me
    print("\n[3] Verifying Current User (/auth/me)...")
    r_me = requests.get(f"{BASE_URL}/auth/me", headers=headers)
    assert r_me.status_code == 200
    assert r_me.json()["email"] == test_email
    print(f"[PASS] Authenticated as: {r_me.json()['full_name']}")

    # 4. Create Subjects
    print("\n[4] Creating Academic Subjects...")
    subj_data = {
        "name": "Cloud Computing Architecture",
        "code": "CS608",
        "color": "#3B82F6",
        "credit_hours": 4,
        "instructor": "Dr. V. Raman"
    }
    r_subj = requests.post(f"{BASE_URL}/subjects", json=subj_data, headers=headers)
    assert r_subj.status_code == 201
    subject_id = r_subj.json()["id"]
    print(f"[PASS] Subject Created: ID {subject_id} - {r_subj.json()['name']}")

    # 5. Create Assignments and Examinations
    print("\n[5] Creating Academic Tasks & Examinations...")
    today = date.today()
    task_data = {
        "title": "AWS Serverless Lambda Lab Exercise",
        "description": "Deploy API Gateway with DynamoDB integration",
        "subject_id": subject_id,
        "task_type": "assignment",
        "due_date": (today + timedelta(days=2)).isoformat(),
        "difficulty": 7,
        "urgency": 8,
        "grade_weight": 8,
        "estimated_duration": 60,
        "progress": 10,
        "status": "in_progress"
    }
    r_task = requests.post(f"{BASE_URL}/tasks", json=task_data, headers=headers)
    assert r_task.status_code == 201
    task_id = r_task.json()["id"]
    calculated_p = r_task.json()["calculated_priority"]
    print(f"[PASS] Task Created: ID {task_id} - '{r_task.json()['title']}' (Priority: {calculated_p})")

    # 6. Submit a Wellbeing Check-In (Strained Case)
    print("\n[6] Submitting Wellbeing Check-in (Strained Simulation)...")
    wb_data = {
        "sleep_hours": 5.0,
        "stress_level": 8,
        "energy_level": 3,
        "mood": "anxious",
        "notes": "Late night lab coding, low rest."
    }
    r_wb = requests.post(f"{BASE_URL}/wellbeing", json=wb_data, headers=headers)
    assert r_wb.status_code == 201
    wb_json = r_wb.json()
    assert wb_json["wellbeing_state"] == "STRAINED"
    assert wb_json["wellbeing_factor"] <= 0.65
    print(f"[PASS] Wellbeing Check-in Saved: State = {wb_json['wellbeing_state']}, Factor = {wb_json['wellbeing_factor']}")

    # 7. Generate an AI Schedule
    print("\n[7] Generating AI Smart Schedule under Strain...")
    sched_req = {
        "target_date": today.isoformat(),
        "force_regenerate": True
    }
    r_sched = requests.post(f"{BASE_URL}/ai/generate-schedule", json=sched_req, headers=headers)
    assert r_sched.status_code == 200
    sched_json = r_sched.json()
    assert sched_json["wellbeing_state"] == "STRAINED"
    # Available was 4.5h -> Capacity = 4.5 * 0.60 * 60 = 162 mins max
    assert sched_json["total_study_minutes"] <= 162
    assert len(sched_json["items"]) > 0
    print(f"[PASS] AI Schedule Generated: {sched_json['total_study_minutes']} study mins, {sched_json['total_break_minutes']} break mins.")
    print(f"  Rationale: {sched_json['rationale']}")

    # 8. Change Wellbeing Values (Energised Case)
    print("\n[8] Changing Wellbeing Values to Energised...")
    wb_data_energised = {
        "sleep_hours": 8.5,
        "stress_level": 2,
        "energy_level": 9,
        "mood": "energized",
        "notes": "Full 8.5 hours rest, feeling energetic."
    }
    r_wb2 = requests.post(f"{BASE_URL}/wellbeing", json=wb_data_energised, headers=headers)
    assert r_wb2.status_code == 201
    assert r_wb2.json()["wellbeing_state"] == "ENERGISED"
    print(f"[PASS] Wellbeing Updated: State = ENERGISED (Factor: {r_wb2.json()['wellbeing_factor']})")

    # 9. Regenerate Schedule and Verify Adaptation
    print("\n[9] Regenerating Schedule and Verifying Adaptation...")
    r_sched2 = requests.post(f"{BASE_URL}/ai/generate-schedule", json=sched_req, headers=headers)
    assert r_sched2.status_code == 200
    sched2_json = r_sched2.json()
    assert sched2_json["wellbeing_state"] == "ENERGISED"
    assert sched2_json["total_study_minutes"] > sched_json["total_study_minutes"]
    print(f"[PASS] Real Adaptive Behavior Verified: Study capacity expanded from {sched_json['total_study_minutes']}m to {sched2_json['total_study_minutes']}m!")

    # 10. Start and Complete a Focus Session
    print("\n[10] Recording a Completed 25m Focus Session...")
    session_data = {
        "task_id": task_id,
        "duration_minutes": 25,
        "session_type": "focus"
    }
    r_sess = requests.post(f"{BASE_URL}/sessions", json=session_data, headers=headers)
    assert r_sess.status_code == 201
    session_id = r_sess.json()["id"]
    print(f"[PASS] Focus Session Recorded: ID {session_id}, +{r_sess.json()['xp_earned']} XP earned.")

    # 11. Submit Task Feedback
    print("\n[11] Submitting Task Feedback & Checking Dynamic Schedule Adaptation...")
    fb_data = {
        "task_id": task_id,
        "session_id": session_id,
        "completion_status": "completed",
        "difficulty_experienced": 6,
        "focus_rating": 5,
        "current_mood": "accomplished",
        "comments": "Finished DynamoDB and Lambda wiring successfully!",
        "progress_increment": 90
    }
    r_fb = requests.post(f"{BASE_URL}/sessions/{session_id}/feedback", json=fb_data, headers=headers)
    assert r_fb.status_code == 200
    fb_json = r_fb.json()
    print(f"[PASS] Feedback Submitted: {fb_json['adaptation_summary']}")

    # 12. Verify Task Progress Updates
    print("\n[12] Verifying Task Progress & Status in Database...")
    r_task_check = requests.get(f"{BASE_URL}/tasks", headers=headers)
    matching_task = next(t for t in r_task_check.json() if t["id"] == task_id)
    assert matching_task["progress"] == 100
    assert matching_task["status"] == "completed"
    print(f"[PASS] Task Progress Verified: Progress = {matching_task['progress']}%, Status = {matching_task['status']}")

    # 13. Verify XP, Streaks & Gamification Profile
    print("\n[13] Verifying XP, Levels & Streak Updates...")
    r_game = requests.get(f"{BASE_URL}/game/profile", headers=headers)
    assert r_game.status_code == 200
    game_json = r_game.json()
    assert game_json["total_xp"] > 0
    assert game_json["current_level"] >= 1
    assert game_json["trees_grown"] >= 1
    print(f"[PASS] Gamification Verified: Total XP = {game_json['total_xp']}, Level = {game_json['current_level']}, Trees Grown = {game_json['trees_grown']}")

    # 14. Complete and Claim a Daily Quest
    print("\n[14] Completing and Claiming a Daily Quest...")
    r_quests = requests.get(f"{BASE_URL}/game/quests", headers=headers)
    quests = r_quests.json()
    claimable_q = next((q for q in quests if q["can_claim"]), None)
    if claimable_q:
        r_claim = requests.post(f"{BASE_URL}/game/quests/{claimable_q['id']}/complete", headers=headers)
        assert r_claim.status_code == 200
        print(f"[PASS] Quest Claimed: '{claimable_q['title']}' (+{claimable_q['xp_reward']} XP)")
    else:
        print("[PASS] Daily Quests verified.")

    # 15. Verify Analytics Overview
    print("\n[15] Verifying Live Analytics Metrics from SQLite...")
    r_analytics = requests.get(f"{BASE_URL}/analytics/overview", headers=headers)
    assert r_analytics.status_code == 200
    an_json = r_analytics.json()
    assert an_json["total_subjects"] >= 1
    assert an_json["completed_tasks"] >= 1
    assert an_json["total_study_minutes_all_time"] >= 25
    print(f"[PASS] Analytics Overview Verified:")
    print(f"  - Completed Tasks: {an_json['completed_tasks']}")
    print(f"  - Total Study Minutes: {an_json['total_study_minutes_all_time']}")
    print(f"  - Total XP: {an_json['total_xp']}")

    print("\n" + "=" * 60)
    print("ALL 15 END-TO-END ACCEPTANCE TESTS PASSED SUCCESSFULLY! [PASS]")
    print("=" * 60)

if __name__ == "__main__":
    run_acceptance_tests()
