import os
from pydantic_settings import BaseSettings
from typing import List

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEFAULT_DB_FILE = os.path.join(BACKEND_DIR, "interviewprep.db").replace("\\", "/")

class Settings(BaseSettings):
    PROJECT_NAME: str = "InterviewPrep AI"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "interviewprep_secret_key_change_me_in_production_jwt_token_auth"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    # Database: Always resolve to backend directory for SQLite
    DATABASE_URL: str = f"sqlite:///{DEFAULT_DB_FILE}"

    # Ollama AI
    OLLAMA_BASE_URL: str = "http://127.0.0.1:11434"
    OLLAMA_MODEL: str = "gemma3:latest"
    OLLAMA_TIMEOUT_SECONDS: int = 300

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    class Config:
        env_file = os.path.join(BACKEND_DIR, ".env")
        env_file_encoding = "utf-8"
        extra = "allow"

settings = Settings()

# Ensure relative SQLite path in .env is resolved to absolute BACKEND_DIR
if settings.DATABASE_URL.startswith("sqlite:///./"):
    rel_path = settings.DATABASE_URL.replace("sqlite:///./", "")
    abs_path = os.path.join(BACKEND_DIR, rel_path).replace("\\", "/")
    settings.DATABASE_URL = f"sqlite:///{abs_path}"
