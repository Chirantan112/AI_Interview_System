from fastapi import APIRouter
from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.dashboard import router as dashboard_router
from app.api.questions import router as questions_router
from app.api.practice import router as practice_router
from app.api.notes import router as notes_router
from app.api.progress import router as progress_router
from app.api.bookmarks import router as bookmarks_router
from app.api.system import router as system_router
from app.api.resumes import router as resumes_router
from app.api.voice import router as voice_router
from app.api.roadmap import router as roadmap_router
from app.api.dsa import router as dsa_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(dashboard_router)
api_router.include_router(questions_router)
api_router.include_router(practice_router)
api_router.include_router(notes_router)
api_router.include_router(progress_router)
api_router.include_router(bookmarks_router)
api_router.include_router(system_router)
api_router.include_router(resumes_router)
api_router.include_router(voice_router)
api_router.include_router(roadmap_router)
api_router.include_router(dsa_router)
