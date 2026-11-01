# STUDORA — Smart Academic Planner with Wellbeing

> **A full-stack, production-grade AI-powered academic planning web application that dynamically balances college workload, exam deadlines, and daily wellbeing.**

---

## 🌟 Overview & Four Core Pillars

STUDORA implements an end-to-end adaptive study lifecycle:

$$\text{STUDENT PROFILE} \longrightarrow \text{ACADEMIC ANALYSIS} \longrightarrow \text{WELLBEING ANALYSIS} \longrightarrow \text{AI SCHEDULE GENERATION} \longrightarrow \text{GAMIFIED STUDY} \longrightarrow \text{FEEDBACK} \longrightarrow \text{ADAPTIVE RE-SCHEDULING} \longrightarrow \text{ANALYTICS}$$

1. **Academic Planning Module**: Full CRUD for enrolled subjects, assignments, course projects, and exam deadlines with custom difficulty ($1-10$), urgency ($1-10$), and grade weightings ($1-10$).
2. **AI Scheduling Engine**:
   - **Normalized Priority Formula**:
     $$\text{Priority} = \alpha U + \beta D + \gamma G + \delta PG$$
     *(where $U$ = Urgency from deadline & student rating, $D$ = Difficulty, $G$ = Grade Weight, $PG$ = Progress Gap)*.
   - **Adaptive Capacity**:
     $$\text{Daily Study Capacity} = \text{Available Free Hours} \times \text{Wellbeing Factor}$$
   - **Three Dynamic States**:
     - **ENERGISED** ($95\%$ capacity, $45\text{m}$ deep-work blocks, challenging tasks first)
     - **BALANCED** ($80\%$ capacity, $35\text{m}$ study blocks, steady breaks)
     - **STRAINED** ($60\%$ capacity, burnout prevention, $25\text{m}$ gentle blocks, $15\text{m}$ restorative rest)
3. **KNN Recommender Engine**: Built with Scikit-learn and StandardScaler, matching student sleep, stress, energy, workload, and historical completion rates to recommend optimal focus durations, break lengths, and interval counts.
4. **StudyQuest Gamification**: XP rewards, level progression, daily quests, consecutive active streaks, milestone badges, Boss Battles converting upcoming exams into preparatory quests, Companion Avatar (`Aura`), Focus Forest, and Breathing Break mini-games.

---

## 🚀 Demo Credentials

The application comes pre-seeded with an official demonstration student:

- **Email**: `rahul@studora.edu`
- **Password**: `Rahul123!`
- **Student**: Rahul Sharma (B.Tech CSE, Third Year, Semester 6)
- **Pre-Loaded Enrolled Subjects**:
  1. Machine Learning (`CS601`)
  2. Database Management Systems (`CS602`)
  3. Computer Networks (`CS603`)
  4. Java Programming (`CS604`)
  5. Operating Systems (`CS605`)
- **Pre-Loaded Demonstration Scenario**:
  - Sleep: $5.0\text{ hours}$
  - Stress: $8/10$
  - Energy: $3/10$
  - Available Time: $3.0\text{ hours}$
  - State: **STRAINED** (Trims study capacity from $180\text{m}$ to $108\text{m}$ to prevent burnout)

*(A 1-click "Sign in as Demo Student" button is also provided on the Login page).*

---

## 🛠️ Tech Stack

### Frontend
- **React.js & Vite**: Fast modular component architecture
- **Tailwind CSS**: Custom modern SaaS theme (Dark Navy `#0B132B`, Deep Purple `#2E1065`, Mint Green `#10B981`, Amber Highlights `#F59E0B`, Soft Lavender `#F5F3FF`)
- **React Router 6**: Client-side protected routing
- **Lucide React**: Clean vector iconography (no primary interface emojis)
- **Recharts**: Responsive SVG charts (Area, Bar, Pie charts)
- **Axios & Canvas Confetti**: API client with JWT interceptor and gamification animations

### Backend
- **Python FastAPI**: High-performance asynchronous REST API
- **SQLAlchemy 2.0**: Relational ORM with foreign key cascades and PRAGMA constraints
- **Pydantic v2**: Type validation and schemas
- **Bcrypt & PyJWT**: Secure password hashing and token authentication
- **Scikit-learn & NumPy**: K-Nearest Neighbors ML recommender and feature scaling
- **Pytest**: Unit tests and end-to-end integration suite

### Database
- **SQLite**: Local persistent database (`studora.db`) with relational integrity

---

## 💻 Exact Startup Commands (PowerShell)

### 1. Start the Backend API Server
Open PowerShell in the project root:
```powershell
cd c:\Users\kappa\OneDrive\Documents\STUDORA
& ".\backend\venv\Scripts\python.exe" -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```
- API Base: `http://127.0.0.1:8000`
- Interactive Swagger UI: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend Web Application
In a second PowerShell terminal:
```powershell
cd c:\Users\kappa\OneDrive\Documents\STUDORA\frontend
npm run dev -- --host 127.0.0.1 --port 5173
```
- Web Application URL: `http://127.0.0.1:5173`

---

## 🧪 Running Automated Tests

### Unit Tests (Pytest)
```powershell
cd c:\Users\kappa\OneDrive\Documents\STUDORA
$env:PYTHONPATH="c:\Users\kappa\OneDrive\Documents\STUDORA\backend"
& ".\backend\venv\Scripts\pytest.exe" backend\tests -v
```
*(Verifies Priority Formula, Wellbeing States, Capacity Constraints, KNN Recommender, Gamification, and Seeder).*

### End-to-End Acceptance Tests
With the backend server running:
```powershell
& ".\backend\venv\Scripts\python.exe" backend\tests\test_e2e_acceptance.py
```
*(Verifies all 15 acceptance workflows end-to-end).*

---

## 📂 Project Structure

```
STUDORA/
├── backend/
│   ├── app/
│   │   ├── api/             # REST endpoints (auth, tasks, wellbeing, ai, study, etc.)
│   │   ├── core/            # Config & JWT / Bcrypt security
│   │   ├── database/        # SQLite engine, models & session
│   │   ├── ai/              # Scheduler engine & Scikit-learn KNN recommender
│   │   ├── schemas/         # Pydantic v2 validation models
│   │   ├── services/        # Gamification service & Demo seeder
│   │   └── main.py          # FastAPI application & lifespan
│   ├── tests/
│   │   ├── test_backend.py          # Pytest unit tests
│   │   └── test_e2e_acceptance.py  # End-to-end integration suite
│   ├── requirements.txt
│   └── main.py
├── frontend/
│   ├── src/
│   │   ├── components/      # Common components (CompanionAvatar, layout Navbar & Sidebar)
│   │   ├── context/         # AuthContext & AppContext
│   │   ├── pages/           # 10 core pages (Dashboard, Planner, Subjects, Wellbeing, Schedule, Quest, Timer, Analytics, Profile, Settings)
│   │   ├── services/        # Axios API client
│   │   ├── App.jsx          # Protected routing
│   │   ├── index.css        # Tailwind directives & theme
│   │   └── main.jsx
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── .env.example
├── .gitignore
├── PROJECT_STATUS.md
└── README.md
```

---

## 📜 Academic Non-Medical Disclaimer
*STUDORA wellbeing scores and pacing thresholds are designed strictly for educational scheduling balance and academic fatigue management. They do not constitute medical, mental health, or psychological diagnoses.*
