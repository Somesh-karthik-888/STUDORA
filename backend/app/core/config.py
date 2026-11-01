import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "STUDORA"
    PROJECT_TITLE: str = "STUDORA – Smart Academic Planner with Wellbeing"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    SECRET_KEY: str = os.getenv("SECRET_KEY", "studora-super-secret-production-key-2026-wellbeing-ai")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # SQLite local persistent database with proper foreign keys enabled
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./studora.db")
    
    # Allowed CORS Origins
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Scheduling Engine Formula Weights: Priority = αU + βD + γG + δPG
    ALPHA_URGENCY: float = 0.35
    BETA_DIFFICULTY: float = 0.20
    GAMMA_GRADE: float = 0.25
    DELTA_PROGRESS_GAP: float = 0.20
    
    # Wellbeing States Thresholds & Factors
    WELLBEING_FACTOR_ENERGISED: float = 0.95
    WELLBEING_FACTOR_BALANCED: float = 0.80
    WELLBEING_FACTOR_STRAINED: float = 0.60
    
    # Gamification
    DAILY_XP_CAP: int = 500
    XP_PER_SESSION: int = 40
    XP_PER_WELLBEING: int = 25
    XP_PER_TASK_COMPLETION: int = 50
    XP_PER_BREAK: int = 15

    model_config = SettingsConfigDict(case_sensitive=True, env_file=".env")

settings = Settings()
