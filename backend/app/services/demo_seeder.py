from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from app.core.security import hash_password
from app.database.models import (
    User, StudentProfile, Subject, Task, WellbeingRecord, 
    UserGameProfile, StudySession, TaskFeedback, XPTransaction,
    SyllabusUnit, SyllabusTopic
)
from app.services.gamification_service import init_global_gamification_definitions

DEMO_SYLLABUS_MAP = {
    "Machine Learning": [
        {
            "unit_number": 1,
            "title": "Supervised Learning Foundations & Regression",
            "description": "Mathematical formulation of parametric prediction models, cost surfaces, and gradient optimization.",
            "topics": [
                {"title": "Supervised vs Unsupervised Paradigms", "hours": 1.5, "completed": True},
                {"title": "Cost Functions & Mean Squared Error Derivation", "hours": 2.0, "completed": True},
                {"title": "Batch Gradient Descent & Learning Rates", "hours": 2.5, "completed": True},
                {"title": "Multi-variable Feature Scaling & Normalization", "hours": 1.5, "completed": False},
            ]
        },
        {
            "unit_number": 2,
            "title": "Classification, Logistic Models & Regularization",
            "description": "Binary and multiclass decision boundaries with variance reduction.",
            "topics": [
                {"title": "Logistic Regression & Sigmoid Activation", "hours": 2.0, "completed": True},
                {"title": "Cross-Entropy Loss Surface Analysis", "hours": 2.0, "completed": False},
                {"title": "L1 Lasso vs L2 Ridge Regularization Penalties", "hours": 1.5, "completed": False},
            ]
        },
        {
            "unit_number": 3,
            "title": "Tree Models & Ensemble Architectures",
            "description": "Non-linear partitioning, bagging, and iterative boosting mechanics.",
            "topics": [
                {"title": "Information Gain, Entropy, and Gini Impurity", "hours": 2.0, "completed": False},
                {"title": "Random Forests & Bootstrap Aggregation", "hours": 2.5, "completed": False},
                {"title": "Gradient Boosted Trees & XGBoost Implementation", "hours": 3.0, "completed": False},
            ]
        },
        {
            "unit_number": 4,
            "title": "Neural Networks & Deep Learning Core",
            "description": "Multi-layer perceptron topology, matrix calculus backpropagation, and activations.",
            "topics": [
                {"title": "Perceptron Computation & Forward Propagation", "hours": 2.0, "completed": False},
                {"title": "Vectorized Backpropagation Calculus Proofs", "hours": 3.0, "completed": False},
                {"title": "Non-linear Activations: ReLU, LeakyReLU, and Softmax", "hours": 1.5, "completed": False},
            ]
        }
    ],
    "Database Management Systems": [
        {
            "unit_number": 1,
            "title": "Relational Data Modeling & Advanced SQL",
            "description": "Mathematical relational algebra, relational calculus, and query optimization.",
            "topics": [
                {"title": "Relational Algebra Operators & Equivalence Rules", "hours": 2.0, "completed": True},
                {"title": "Complex Multi-Table Joins & Correlated Subqueries", "hours": 2.5, "completed": True},
                {"title": "SQL Views, Stored Procedures, and Integrity Constraints", "hours": 1.5, "completed": True},
            ]
        },
        {
            "unit_number": 2,
            "title": "Schema Decomposition & Formal Normalization",
            "description": "Functional dependencies, lossless joins, and dependency preservation.",
            "topics": [
                {"title": "Functional Dependencies & Armstrong's Axioms", "hours": 2.0, "completed": True},
                {"title": "Third Normal Form (3NF) Synthesis Algorithm", "hours": 2.5, "completed": False},
                {"title": "Boyce-Codd Normal Form (BCNF) Decomposition Proofs", "hours": 2.5, "completed": False},
            ]
        },
        {
            "unit_number": 3,
            "title": "Transaction Processing & Concurrency Control",
            "description": "ACID guarantees, conflict serializability, and deadlock handling.",
            "topics": [
                {"title": "ACID Properties & Transaction State Machine", "hours": 1.5, "completed": False},
                {"title": "Conflict & View Serializability Precedence Graphs", "hours": 2.0, "completed": False},
                {"title": "Two-Phase Locking (Strict 2PL) Protocol", "hours": 2.0, "completed": False},
            ]
        },
        {
            "unit_number": 4,
            "title": "Storage Structures & Indexing Techniques",
            "description": "B+ Tree balanced indices, hash indices, and buffer management.",
            "topics": [
                {"title": "B+ Tree Index Insertion & Node Splitting Mechanics", "hours": 2.5, "completed": False},
                {"title": "Clustered vs Non-Clustered File Organization", "hours": 1.5, "completed": False},
            ]
        }
    ],
    "Artificial Intelligence Ethics": [
        {
            "unit_number": 1,
            "title": "Algorithmic Fairness & Bias Mitigation",
            "description": "Statistical fairness metrics, representation parity, and disparate impact.",
            "topics": [
                {"title": "Demographic Parity vs Equalized Odds Mathematical Definitions", "hours": 2.0, "completed": True},
                {"title": "Historical, Sampling, and Measurement Bias in Datasets", "hours": 2.0, "completed": True},
                {"title": "Pre-processing and In-processing Debiasing Algorithms", "hours": 2.5, "completed": False},
            ]
        },
        {
            "unit_number": 2,
            "title": "Model Interpretability & Explainable AI (XAI)",
            "description": "Local and global post-hoc explanations for black-box neural networks.",
            "topics": [
                {"title": "LIME (Local Interpretable Model-agnostic Explanations)", "hours": 2.0, "completed": False},
                {"title": "Shapley Additive Explanations (SHAP) Game Theoretic Proofs", "hours": 2.5, "completed": False},
            ]
        },
        {
            "unit_number": 3,
            "title": "AI Governance, Auditing & Policy Frameworks",
            "description": "Regulatory frameworks, risk classification, and audit logging.",
            "topics": [
                {"title": "EU AI Act High-Risk Category Compliance Criteria", "hours": 2.0, "completed": False},
                {"title": "Model Cards & Continuous System Auditing Protocols", "hours": 1.5, "completed": False},
            ]
        }
    ],
    "Computer Networks": [
        {
            "unit_number": 1,
            "title": "Transport Layer Protocols & Reliability",
            "description": "Sliding window flow control, TCP congestion avoidance, and UDP.",
            "topics": [
                {"title": "TCP 3-Way Handshake & Connection Teardown", "hours": 2.0, "completed": True},
                {"title": "Congestion Control: Slow Start, AIMD, and Fast Recovery", "hours": 2.5, "completed": False},
                {"title": "Multi-threaded Socket Programming in Python", "hours": 2.0, "completed": False},
            ]
        },
        {
            "unit_number": 2,
            "title": "Network Layer Routing & Addressing",
            "description": "CIDR subnetting, distance vector, and link state routing protocols.",
            "topics": [
                {"title": "IPv4 Subnetting, VLSM & Supernetting", "hours": 2.0, "completed": False},
                {"title": "Dijkstra's Link-State vs Bellman-Ford Distance-Vector", "hours": 2.5, "completed": False},
            ]
        }
    ],
    "Java Programming": [
        {
            "unit_number": 1,
            "title": "Object-Oriented Design & JVM Architecture",
            "description": "Polymorphism, memory management, garbage collection, and generics.",
            "topics": [
                {"title": "Memory Layout: Heap, Stack, Metaspace & GC Generations", "hours": 2.5, "completed": True},
                {"title": "Generics, Wildcards, and Type Erasure", "hours": 2.0, "completed": True},
            ]
        },
        {
            "unit_number": 2,
            "title": "Enterprise Spring Boot Microservices",
            "description": "Dependency injection, Spring Data JPA, and RESTful security.",
            "topics": [
                {"title": "Spring Inversion of Control (IoC) & Bean Lifecycle", "hours": 2.0, "completed": False},
                {"title": "Spring Data JPA Repository Queries & Entity Mapping", "hours": 2.5, "completed": False},
                {"title": "JWT Authentication Filter & Stateless Security Chains", "hours": 2.5, "completed": False},
            ]
        }
    ],
    "Operating Systems": [
        {
            "unit_number": 1,
            "title": "Process Synchronization & Concurrency",
            "description": "Critical section problem, semaphores, mutexes, and deadlocks.",
            "topics": [
                {"title": "Peterson's Algorithm & Hardware Atomic Primitives (TAS/CAS)", "hours": 2.0, "completed": True},
                {"title": "Classical Synchronization: Producer-Consumer & Readers-Writers", "hours": 2.5, "completed": True},
                {"title": "Banker's Safety & Resource Request Algorithms for Deadlock", "hours": 2.5, "completed": False},
            ]
        },
        {
            "unit_number": 2,
            "title": "Virtual Memory & Page Replacement",
            "description": "Paging architectures, TLB translation, and working set models.",
            "topics": [
                {"title": "Multi-Level Paging & Inverted Page Tables", "hours": 2.0, "completed": False},
                {"title": "Page Replacement: LRU, Clock, and Optimal Belady Algorithms", "hours": 2.0, "completed": False},
            ]
        }
    ]
}

def _ensure_demo_syllabus(db: Session, user_id: int):
    """Ensures enrolled demo subjects have rich syllabus units and topics."""
    subjects = db.query(Subject).filter(Subject.user_id == user_id).all()
    for s in subjects:
        if s.syllabus_units and len(s.syllabus_units) > 0:
            continue
        units_spec = DEMO_SYLLABUS_MAP.get(s.name)
        if not units_spec:
            # Generate default units
            units_spec = [
                {
                    "unit_number": 1,
                    "title": f"{s.name} Core Fundamentals",
                    "description": f"Essential theoretical foundations and concepts for {s.name}.",
                    "topics": [
                        {"title": f"Introduction & Architecture of {s.name}", "hours": 2.0, "completed": True},
                        {"title": f"Fundamental Models and Formulations", "hours": 2.5, "completed": False},
                    ]
                },
                {
                    "unit_number": 2,
                    "title": f"Advanced {s.name} Practical Applications",
                    "description": f"Applied implementations and case studies in {s.name}.",
                    "topics": [
                        {"title": f"Methodological Problem Solving", "hours": 2.0, "completed": False},
                        {"title": f"Capstone Project Formulation", "hours": 3.0, "completed": False},
                    ]
                }
            ]

        for u_data in units_spec:
            unit = SyllabusUnit(
                subject_id=s.id,
                unit_number=u_data["unit_number"],
                title=u_data["title"],
                description=u_data["description"]
            )
            db.add(unit)
            db.flush()
            for idx, t_data in enumerate(u_data["topics"]):
                topic = SyllabusTopic(
                    unit_id=unit.id,
                    title=t_data["title"],
                    estimated_hours=t_data["hours"],
                    is_completed=t_data["completed"],
                    completed_at=datetime.utcnow() if t_data["completed"] else None,
                    order_index=idx + 1
                )
                db.add(topic)
    db.commit()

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
            _ensure_demo_syllabus(db, existing_user.id)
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

    # Seed syllabus units & topics
    _ensure_demo_syllabus(db, rahul.id)

    db.commit()
    return rahul
