from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.session import engine, Base, SessionLocal
import app.database.models  # Ensures all ORM models are registered in Base.metadata
from app.services.gamification_service import init_global_gamification_definitions
from app.services.demo_seeder import seed_demo_data

# Import API Routers
from app.api.auth import router as auth_router
from app.api.profile import router as profile_router
from app.api.subjects import router as subjects_router
from app.api.tasks import router as tasks_router
from app.api.wellbeing import router as wellbeing_router
from app.api.ai import router as ai_router
from app.api.study import router as study_router
from app.api.gamification import router as gamification_router
from app.api.analytics import router as analytics_router
from app.api.demo import router as demo_router

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        init_global_gamification_definitions(db)
        seed_demo_data(db, force_reset=False)
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(
    title=settings.PROJECT_TITLE,
    description="STUDORA is an AI-powered academic planning web application that creates personalized daily and weekly study schedules based on academic workload, available time, and self-reported wellbeing.",
    version=settings.VERSION,
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(profile_router, prefix=settings.API_V1_STR)
app.include_router(subjects_router, prefix=settings.API_V1_STR)
app.include_router(tasks_router, prefix=settings.API_V1_STR)
app.include_router(wellbeing_router, prefix=settings.API_V1_STR)
app.include_router(ai_router, prefix=settings.API_V1_STR)
app.include_router(study_router, prefix=settings.API_V1_STR)
app.include_router(gamification_router, prefix=settings.API_V1_STR)
app.include_router(analytics_router, prefix=settings.API_V1_STR)
app.include_router(demo_router, prefix=settings.API_V1_STR)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "mode": "production-style-local"
    }

if __name__ == "__main__":
    import uvicorn
    init_db()
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
