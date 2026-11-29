import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.preference import UserPreference
from app.models.question import Question
from app.models.practice import PracticeSession, Answer
from app.models.note import Note
from app.schemas.progress import DashboardStats, ActivityDay, Recommendation
from app.services.ai_service import ai_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("", response_model=DashboardStats)
async def get_dashboard_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # User preference
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    selected_role = pref.job_role if pref else "Full Stack Developer"
    experience_level = pref.experience_level if pref else "Intermediate"

    # Actual database metrics
    total_practiced = db.query(Answer).filter(Answer.user_id == current_user.id).count()
    questions_completed = db.query(Question).filter(
        Question.user_id == current_user.id,
        Question.is_completed == True
    ).count()

    total_questions = db.query(Question).filter(Question.user_id == current_user.id).count()
    completion_percentage = (
        round((questions_completed / total_questions) * 100, 1) if total_questions > 0 else 0.0
    )

    avg_score_raw = db.query(func.avg(Answer.overall_score)).filter(Answer.user_id == current_user.id).scalar()
    average_score = round(float(avg_score_raw), 1) if avg_score_raw is not None else 0.0

    total_notes = db.query(Note).filter(Note.user_id == current_user.id).count()

    # Recent practice sessions
    recent_sessions_q = db.query(PracticeSession).filter(
        PracticeSession.user_id == current_user.id
    ).order_by(PracticeSession.started_at.desc()).limit(5).all()

    recent_sessions = []
    for s in recent_sessions_q:
        s_avg = db.query(func.avg(Answer.overall_score)).filter(Answer.session_id == s.id).scalar()
        recent_sessions.append({
            "id": s.id,
            "job_role": s.job_role,
            "interview_type": s.interview_type,
            "difficulty": s.difficulty,
            "started_at": s.started_at.isoformat(),
            "total_questions": s.total_questions,
            "is_completed": s.is_completed,
            "average_score": round(float(s_avg), 1) if s_avg is not None else None
        })

    # Recent notes
    recent_notes_q = db.query(Note).filter(
        Note.user_id == current_user.id
    ).order_by(Note.updated_at.desc()).limit(5).all()

    recent_notes = [{
        "id": n.id,
        "title": n.title,
        "category": n.category,
        "updated_at": n.updated_at.isoformat(),
        "is_pinned": n.is_pinned
    } for n in recent_notes_q]

    # Weekly preparation activity (last 7 days counts of answers submitted)
    today = datetime.date.today()
    weekly_activity: list[ActivityDay] = []
    for i in range(6, -1, -1):
        day = today - datetime.timedelta(days=i)
        day_start = datetime.datetime.combine(day, datetime.time.min)
        day_end = datetime.datetime.combine(day, datetime.time.max)
        count = db.query(Answer).filter(
            Answer.user_id == current_user.id,
            Answer.created_at >= day_start,
            Answer.created_at <= day_end
        ).count()
        weekly_activity.append(ActivityDay(date=day.strftime("%a"), count=count))

    # Weak areas calculation from actual low-scoring answers (< 7.0)
    low_answers = db.query(Answer).join(Question).filter(
        Answer.user_id == current_user.id,
        Answer.overall_score < 7.0
    ).order_by(Answer.overall_score.asc()).limit(5).all()

    weak_topics_data = []
    for la in low_answers:
        if la.question:
            weak_topics_data.append({
                "topic": la.question.topic,
                "category": la.question.category,
                "score": la.overall_score
            })

    # Recommended areas: generate based on real performance
    recommended_areas: list[Recommendation] = []
    if weak_topics_data:
        try:
            recommended_areas = await ai_service.generate_progress_recommendations(
                job_role=selected_role,
                weak_topics=weak_topics_data,
                overall_avg=average_score
            )
        except Exception:
            # Fallback based on real weak topics if AI is temporarily unreachable
            for wt in weak_topics_data[:3]:
                recommended_areas.append(Recommendation(
                    area=wt["topic"],
                    priority="High" if wt["score"] < 5.0 else "Medium",
                    reason=f"Scored {wt['score']}/10 during practice.",
                    action_plan=f"Review fundamentals in {wt['category']} and generate 5 practice questions."
                ))
    else:
        # User has no low scores or hasn't started yet
        recommended_areas = [
            Recommendation(
                area="Technical Fundamentals",
                priority="Medium",
                reason="Kickstart your interview preparation routine.",
                action_plan="Start a 5-question mock practice session in your chosen role."
            ),
            Recommendation(
                area="Study Notes & Revision",
                priority="Low",
                reason="Structured notes reinforce recall during technical rounds.",
                action_plan="Generate AI study notes for common core interview concepts."
            )
        ]

    return DashboardStats(
        selected_role=selected_role,
        experience_level=experience_level,
        total_practiced=total_practiced,
        questions_completed=questions_completed,
        average_score=average_score,
        total_notes=total_notes,
        completion_percentage=completion_percentage,
        recent_sessions=recent_sessions,
        recent_notes=recent_notes,
        weekly_activity=weekly_activity,
        recommended_areas=recommended_areas
    )
