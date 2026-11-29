from app.schemas.auth import LoginRequest, RegisterRequest, Token, TokenPayload
from app.schemas.user import UserOut, UserPreferenceCreate, UserPreferenceUpdate, UserPreferenceOut, UserUpdate
from app.schemas.question import (
    QuestionCreate, QuestionOut, QuestionGenerateRequest,
    GeneratedQuestionItem, QuestionGenerateResponse
)
from app.schemas.practice import (
    PracticeStartRequest, PracticeSubmitAnswerRequest,
    AIEvaluationResult, AnswerOut, PracticeSessionOut
)
from app.schemas.note import NoteCreate, NoteUpdate, NoteOut, NoteGenerateRequest, NoteActionRequest
from app.schemas.progress import (
    DashboardStats, ProgressOverview, TopicPerformance,
    DifficultyPerformance, Recommendation
)
from app.schemas.ai import OllamaStatus, ModelConfigRequest
from app.schemas.resume import (
    CategoryScores, ImprovedBullet, ResumeAnalyzeRequest,
    ResumeAnalysisOut, ResumeOut
)
from app.schemas.voice import (
    VoiceStartRequest, VoiceTurnRequest, VoiceTurnResponse,
    VoiceTranscriptOut, VoiceEvaluationOut, VoiceInterviewOut
)
from app.schemas.roadmap import (
    TopicItem, PreparationRoadmapOut, GenerateRoadmapRequest
)

__all__ = [
    "LoginRequest", "RegisterRequest", "Token", "TokenPayload",
    "UserOut", "UserPreferenceCreate", "UserPreferenceUpdate", "UserPreferenceOut", "UserUpdate",
    "QuestionCreate", "QuestionOut", "QuestionGenerateRequest",
    "GeneratedQuestionItem", "QuestionGenerateResponse",
    "PracticeStartRequest", "PracticeSubmitAnswerRequest",
    "AIEvaluationResult", "AnswerOut", "PracticeSessionOut",
    "NoteCreate", "NoteUpdate", "NoteOut", "NoteGenerateRequest", "NoteActionRequest",
    "DashboardStats", "ProgressOverview", "TopicPerformance",
    "DifficultyPerformance", "Recommendation",
    "OllamaStatus", "ModelConfigRequest",
    "CategoryScores", "ImprovedBullet", "ResumeAnalyzeRequest",
    "ResumeAnalysisOut", "ResumeOut",
    "VoiceStartRequest", "VoiceTurnRequest", "VoiceTurnResponse",
    "VoiceTranscriptOut", "VoiceEvaluationOut", "VoiceInterviewOut",
    "TopicItem", "PreparationRoadmapOut", "GenerateRoadmapRequest"
]
