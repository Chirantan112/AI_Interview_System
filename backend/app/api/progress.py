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
from app.schemas.progress import (
    ProgressOverview, ActivityDay, TopicPerformance, DifficultyPerformance, Recommendation
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/progress", tags=["Progress"])

@router.get("/overview", response_model=ProgressOverview)
async def get_progress_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_attempted = db.query(Answer).filter(Answer.user_id == current_user.id).count()
    total_completed = db.query(Question).filter(
        Question.user_id == current_user.id,
        Question.is_completed == True
    ).count()

    sessions_completed = db.query(PracticeSession).filter(
        PracticeSession.user_id == current_user.id,
        PracticeSession.is_completed == True
    ).count()

    total_notes = db.query(Note).filter(Note.user_id == current_user.id).count()

    avg_score_raw = db.query(func.avg(Answer.overall_score)).filter(Answer.user_id == current_user.id).scalar()
    average_score = round(float(avg_score_raw), 1) if avg_score_raw is not None else 0.0

    # Score trend over time (chronological answers)
    answers_chrono = db.query(Answer).filter(
        Answer.user_id == current_user.id
    ).order_by(Answer.created_at.asc()).all()

    score_trend = [
        {
            "id": a.id,
            "date": a.created_at.strftime("%b %d"),
            "score": round(a.overall_score, 1),
            "accuracy": round(a.technical_accuracy, 1),
            "relevance": round(a.relevance, 1),
            "completeness": round(a.completeness, 1),
            "clarity": round(a.clarity, 1)
        }
        for a in answers_chrono[-20:] # last 20 evaluations
    ]

    # Topic performance
    topic_perf_q = db.query(
        Question.topic,
        Question.category,
        func.count(Answer.id).label("attempted"),
        func.avg(Answer.overall_score).label("avg_score")
    ).join(Answer, Answer.question_id == Question.id).filter(
        Answer.user_id == current_user.id
    ).group_by(Question.topic, Question.category).all()

    topic_performance = [
        TopicPerformance(
            topic=t.topic,
            category=t.category,
            attempted=t.attempted,
            avg_score=round(float(t.avg_score), 1)
        )
        for t in topic_perf_q
    ]

    # Difficulty performance
    diff_perf_q = db.query(
        Question.difficulty,
        func.count(Answer.id).label("attempted"),
        func.avg(Answer.overall_score).label("avg_score")
    ).join(Answer, Answer.question_id == Question.id).filter(
        Answer.user_id == current_user.id
    ).group_by(Question.difficulty).all()

    difficulty_performance = [
        DifficultyPerformance(
            difficulty=d.difficulty,
            attempted=d.attempted,
            avg_score=round(float(d.avg_score), 1)
        )
        for d in diff_perf_q
    ]

    # 14-day activity history
    today = datetime.date.today()
    activity_history: list[ActivityDay] = []
    for i in range(13, -1, -1):
        day = today - datetime.timedelta(days=i)
        day_start = datetime.datetime.combine(day, datetime.time.min)
        day_end = datetime.datetime.combine(day, datetime.time.max)
        count = db.query(Answer).filter(
            Answer.user_id == current_user.id,
            Answer.created_at >= day_start,
            Answer.created_at <= day_end
        ).count()
        activity_history.append(ActivityDay(date=day.strftime("%m/%d"), count=count))

    # Weak topics for AI recommendations
    weak_topics_data = [
        {"topic": tp.topic, "category": tp.category, "score": tp.avg_score}
        for tp in topic_performance if tp.avg_score < 7.0
    ]

    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    selected_role = pref.job_role if pref else "Software Engineer"

    ai_recommendations: list[Recommendation] = []
    if weak_topics_data:
        try:
            ai_recommendations = await ai_service.generate_progress_recommendations(
                job_role=selected_role,
                weak_topics=weak_topics_data,
                overall_avg=average_score
            )
        except Exception:
            for wt in weak_topics_data[:3]:
                ai_recommendations.append(Recommendation(
                    area=wt["topic"],
                    priority="High" if wt["score"] < 5.0 else "Medium",
                    reason=f"Average evaluation score is {wt['score']}/10.",
                    action_plan=f"Target practice sessions on {wt['category']} and generate concept notes."
                ))
    else:
        ai_recommendations = [
            Recommendation(
                area="Maintain Practice Cadence",
                priority="Medium",
                reason="Steady daily repetitions ensure muscle memory for live technical screening.",
                action_plan="Attempt at least 3 questions in Hard difficulty mode."
            )
        ]

    return ProgressOverview(
        total_attempted=total_attempted,
        total_completed=total_completed,
        average_score=average_score,
        sessions_completed=sessions_completed,
        total_notes=total_notes,
        score_trend=score_trend,
        topic_performance=topic_performance,
        difficulty_performance=difficulty_performance,
        activity_history=activity_history,
        ai_recommendations=ai_recommendations
    )
