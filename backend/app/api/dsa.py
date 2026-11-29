import json
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, func

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.dsa import (
    Company,
    DSAQuestion,
    DSAQuestionCompany,
    DSAQuestionProgress,
    DSAQuestionBookmark,
    DSAQuestionSource,
)
from app.schemas.dsa import (
    CompanyOut,
    CompanySummary,
    DSAQuestionOut,
    DSAQuestionDetailOut,
    DSAQuestionListResponse,
    DSAQuestionSimpleCompany,
    DSAProgressUpdate,
    DSABookmarkToggle,
    DSAGenerateRequest,
    DSAHintRequest,
    DSAHintResponse,
    DSAAnalyzeRequest,
    DSAAnalyzeResponse,
    DSAImportStats,
)
from app.services.dsa_ai_service import DSAAIService
from app.services.dsa_importer import import_company_dsa_questions, VALID_TOPICS

router = APIRouter(prefix="/dsa", tags=["Company DSA Question Bank"])
dsa_ai = DSAAIService()

@router.get("/topics", response_model=List[str])
def get_valid_dsa_topics():
    """Returns the list of 25 supported DSA topics."""
    return VALID_TOPICS

@router.get("/companies", response_model=List[CompanyOut])
def get_companies(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve all companies with question statistics and user solved counts."""
    companies = db.query(Company).order_by(Company.name).all()
    results = []

    for comp in companies:
        # Get all question IDs associated with this company
        assoc_q_ids = (
            db.query(DSAQuestionCompany.question_id)
            .filter(DSAQuestionCompany.company_id == comp.id)
            .subquery()
        )

        total_q = db.query(DSAQuestion).filter(DSAQuestion.id.in_(assoc_q_ids)).count()
        easy_c = db.query(DSAQuestion).filter(DSAQuestion.id.in_(assoc_q_ids), DSAQuestion.difficulty == "Easy").count()
        med_c = db.query(DSAQuestion).filter(DSAQuestion.id.in_(assoc_q_ids), DSAQuestion.difficulty == "Medium").count()
        hard_c = db.query(DSAQuestion).filter(DSAQuestion.id.in_(assoc_q_ids), DSAQuestion.difficulty == "Hard").count()

        # Solved by current user
        solved_c = (
            db.query(DSAQuestionProgress)
            .filter(
                DSAQuestionProgress.user_id == current_user.id,
                DSAQuestionProgress.question_id.in_(assoc_q_ids),
                DSAQuestionProgress.status == "solved",
            )
            .count()
        )

        results.append(
            CompanyOut(
                id=comp.id,
                name=comp.name,
                slug=comp.slug,
                description=comp.description,
                logo_url=comp.logo_url,
                color=comp.color,
                created_at=comp.created_at,
                total_questions=total_q,
                solved_questions=solved_c,
                easy_count=easy_c,
                medium_count=med_c,
                hard_count=hard_c,
            )
        )

    return results

@router.get("/companies/{company_id}/summary", response_model=CompanySummary)
def get_company_summary(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Detailed summary of a company's question bank distribution."""
    comp = db.query(Company).filter(Company.id == company_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Company not found")

    assoc_q_ids = (
        db.query(DSAQuestionCompany.question_id)
        .filter(DSAQuestionCompany.company_id == comp.id)
        .subquery()
    )

    questions = db.query(DSAQuestion).filter(DSAQuestion.id.in_(assoc_q_ids)).all()
    topic_dist = {}
    diff_dist = {"Easy": 0, "Medium": 0, "Hard": 0}

    for q in questions:
        topic_dist[q.topic] = topic_dist.get(q.topic, 0) + 1
        diff_dist[q.difficulty] = diff_dist.get(q.difficulty, 0) + 1

    solved_c = (
        db.query(DSAQuestionProgress)
        .filter(
            DSAQuestionProgress.user_id == current_user.id,
            DSAQuestionProgress.question_id.in_(assoc_q_ids),
            DSAQuestionProgress.status == "solved",
        )
        .count()
    )

    company_out = CompanyOut(
        id=comp.id,
        name=comp.name,
        slug=comp.slug,
        description=comp.description,
        logo_url=comp.logo_url,
        color=comp.color,
        created_at=comp.created_at,
        total_questions=len(questions),
        solved_questions=solved_c,
        easy_count=diff_dist.get("Easy", 0),
        medium_count=diff_dist.get("Medium", 0),
        hard_count=diff_dist.get("Hard", 0),
    )

    # Top 5 highest frequency problems
    top_q = (
        db.query(DSAQuestion)
        .filter(DSAQuestion.id.in_(assoc_q_ids))
        .order_by(desc(DSAQuestion.interview_frequency))
        .limit(5)
        .all()
    )

    return CompanySummary(
        company=company_out,
        topic_distribution=topic_dist,
        difficulty_distribution=diff_dist,
        frequently_asked=[{"id": q.id, "title": q.title, "difficulty": q.difficulty, "frequency": q.interview_frequency} for q in top_q]
    )

@router.get("/questions", response_model=DSAQuestionListResponse)
def get_dsa_questions(
    company_id: Optional[int] = None,
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    status_filter: Optional[str] = Query("all", pattern="^(all|unsolved|attempted|solved)$"),
    bookmarked_only: bool = False,
    source_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = Query("frequency", pattern="^(frequency|title|difficulty|newest)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Search and filter DSA questions across company, topic, difficulty, and user progress.
    """
    query = db.query(DSAQuestion)

    # Company filter
    if company_id:
        assoc_q_ids = (
            db.query(DSAQuestionCompany.question_id)
            .filter(DSAQuestionCompany.company_id == company_id)
            .subquery()
        )
        query = query.filter(DSAQuestion.id.in_(assoc_q_ids))

    # Topic filter
    if topic and topic.strip():
        query = query.filter(DSAQuestion.topic == topic.strip())

    # Difficulty filter
    if difficulty and difficulty.strip():
        query = query.filter(DSAQuestion.difficulty == difficulty.strip().capitalize())

    # Source type filter
    if source_type and source_type.strip():
        query = query.filter(DSAQuestion.source_type == source_type.strip())

    # Search keyword
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                DSAQuestion.title.ilike(pattern),
                DSAQuestion.tags.ilike(pattern),
                DSAQuestion.description.ilike(pattern),
            )
        )

    # User Bookmarks filter
    if bookmarked_only:
        bm_q_ids = (
            db.query(DSAQuestionBookmark.question_id)
            .filter(DSAQuestionBookmark.user_id == current_user.id)
            .subquery()
        )
        query = query.filter(DSAQuestion.id.in_(bm_q_ids))

    # User Status filter
    if status_filter != "all":
        progress_q_ids = (
            db.query(DSAQuestionProgress.question_id)
            .filter(
                DSAQuestionProgress.user_id == current_user.id,
                DSAQuestionProgress.status == status_filter,
            )
            .subquery()
        )
        if status_filter in ["solved", "attempted"]:
            query = query.filter(DSAQuestion.id.in_(progress_q_ids))
        elif status_filter == "unsolved":
            query = query.filter(~DSAQuestion.id.in_(progress_q_ids))

    # Sorting
    if sort_by == "frequency":
        query = query.order_by(desc(DSAQuestion.interview_frequency), DSAQuestion.title)
    elif sort_by == "newest":
        query = query.order_by(desc(DSAQuestion.created_at))
    elif sort_by == "title":
        query = query.order_by(DSAQuestion.title)
    elif sort_by == "difficulty":
        query = query.order_by(DSAQuestion.difficulty, desc(DSAQuestion.interview_frequency))

    total = query.count()
    offset = (page - 1) * page_size
    items = query.offset(offset).limit(page_size).all()
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    # Preload user progress and bookmarks for these questions
    q_ids = [q.id for q in items]
    progress_map = {}
    if q_ids:
        progress_records = (
            db.query(DSAQuestionProgress)
            .filter(
                DSAQuestionProgress.user_id == current_user.id,
                DSAQuestionProgress.question_id.in_(q_ids),
            )
            .all()
        )
        for p in progress_records:
            progress_map[p.question_id] = p

    bookmark_set = set()
    if q_ids:
        bm_records = (
            db.query(DSAQuestionBookmark.question_id)
            .filter(
                DSAQuestionBookmark.user_id == current_user.id,
                DSAQuestionBookmark.question_id.in_(q_ids),
            )
            .all()
        )
        bookmark_set = {b[0] for b in bm_records}

    # Format question output items
    output_questions = []
    for q in items:
        p = progress_map.get(q.id)
        # Get associated companies
        comp_assocs = (
            db.query(DSAQuestionCompany, Company)
            .join(Company, DSAQuestionCompany.company_id == Company.id)
            .filter(DSAQuestionCompany.question_id == q.id)
            .all()
        )
        companies_simple = [
            DSAQuestionSimpleCompany(
                id=c.id,
                name=c.name,
                slug=c.slug,
                frequency_weight=qc.frequency_weight,
            )
            for qc, c in comp_assocs
        ]

        output_questions.append(
            DSAQuestionOut(
                id=q.id,
                title=q.title,
                slug=q.slug,
                description=q.description,
                difficulty=q.difficulty,
                topic=q.topic,
                constraints=q.constraints,
                examples=q.examples,
                expected_approach=q.expected_approach,
                solution=q.solution,
                time_complexity=q.time_complexity,
                space_complexity=q.space_complexity,
                source_type=q.source_type,
                source_url=q.source_url,
                tags=q.tags,
                interview_frequency=q.interview_frequency,
                created_at=q.created_at,
                updated_at=q.updated_at,
                companies=companies_simple,
                status=p.status if p else "unsolved",
                is_bookmarked=q.id in bookmark_set,
                attempts_count=p.attempts_count if p else 0,
                user_notes=p.user_notes if p else None,
                user_code=p.user_code if p else None,
            )
        )

    # Compute overall stats
    total_bank = db.query(DSAQuestion).count()
    total_solved = (
        db.query(DSAQuestionProgress)
        .filter(DSAQuestionProgress.user_id == current_user.id, DSAQuestionProgress.status == "solved")
        .count()
    )
    easy_total = db.query(DSAQuestion).filter(DSAQuestion.difficulty == "Easy").count()
    med_total = db.query(DSAQuestion).filter(DSAQuestion.difficulty == "Medium").count()
    hard_total = db.query(DSAQuestion).filter(DSAQuestion.difficulty == "Hard").count()

    stats = {
        "total_bank_questions": total_bank,
        "user_solved_count": total_solved,
        "easy_count": easy_total,
        "medium_count": med_total,
        "hard_count": hard_total,
        "filter_matched_count": total,
    }

    return DSAQuestionListResponse(
        questions=output_questions,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        stats=stats,
    )

@router.get("/questions/{question_id}", response_model=DSAQuestionDetailOut)
def get_dsa_question_detail(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve full details for a single DSA question."""
    q = db.query(DSAQuestion).filter(DSAQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    p = (
        db.query(DSAQuestionProgress)
        .filter(
            DSAQuestionProgress.user_id == current_user.id,
            DSAQuestionProgress.question_id == q.id,
        )
        .first()
    )
    is_bm = (
        db.query(DSAQuestionBookmark)
        .filter(
            DSAQuestionBookmark.user_id == current_user.id,
            DSAQuestionBookmark.question_id == q.id,
        )
        .first()
        is not None
    )

    comp_assocs = (
        db.query(DSAQuestionCompany, Company)
        .join(Company, DSAQuestionCompany.company_id == Company.id)
        .filter(DSAQuestionCompany.question_id == q.id)
        .all()
    )
    companies_simple = [
        DSAQuestionSimpleCompany(
            id=c.id,
            name=c.name,
            slug=c.slug,
            frequency_weight=qc.frequency_weight,
        )
        for qc, c in comp_assocs
    ]

    return DSAQuestionDetailOut(
        id=q.id,
        title=q.title,
        slug=q.slug,
        description=q.description,
        difficulty=q.difficulty,
        topic=q.topic,
        constraints=q.constraints,
        examples=q.examples,
        expected_approach=q.expected_approach,
        solution=q.solution,
        time_complexity=q.time_complexity,
        space_complexity=q.space_complexity,
        source_type=q.source_type,
        source_url=q.source_url,
        tags=q.tags,
        interview_frequency=q.interview_frequency,
        created_at=q.created_at,
        updated_at=q.updated_at,
        companies=companies_simple,
        status=p.status if p else "unsolved",
        is_bookmarked=is_bm,
        attempts_count=p.attempts_count if p else 0,
        user_notes=p.user_notes if p else None,
        user_code=p.user_code if p else None,
    )

@router.post("/questions/{question_id}/progress")
def update_question_progress(
    question_id: int,
    req: DSAProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a question as solved/attempted/unsolved, and update user notes or code."""
    q = db.query(DSAQuestion).filter(DSAQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    p = (
        db.query(DSAQuestionProgress)
        .filter(
            DSAQuestionProgress.user_id == current_user.id,
            DSAQuestionProgress.question_id == question_id,
        )
        .first()
    )

    now = datetime.utcnow()
    if not p:
        p = DSAQuestionProgress(
            user_id=current_user.id,
            question_id=question_id,
            status=req.status,
            attempts_count=1 if req.status in ["attempted", "solved"] else 0,
            user_notes=req.user_notes,
            user_code=req.user_code,
            last_attempted_at=now,
            completed_at=now if req.status == "solved" else None,
        )
        db.add(p)
    else:
        p.status = req.status
        if req.status in ["attempted", "solved"]:
            p.attempts_count += 1
        if req.user_notes is not None:
            p.user_notes = req.user_notes
        if req.user_code is not None:
            p.user_code = req.user_code
        p.last_attempted_at = now
        if req.status == "solved" and not p.completed_at:
            p.completed_at = now
        elif req.status != "solved":
            p.completed_at = None

    db.commit()
    return {"message": "Progress updated successfully", "status": p.status, "attempts": p.attempts_count}

@router.post("/questions/{question_id}/bookmark", response_model=DSABookmarkToggle)
def toggle_question_bookmark(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Toggle question bookmark for candidate quick access."""
    q = db.query(DSAQuestion).filter(DSAQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    bm = (
        db.query(DSAQuestionBookmark)
        .filter(
            DSAQuestionBookmark.user_id == current_user.id,
            DSAQuestionBookmark.question_id == question_id,
        )
        .first()
    )

    if bm:
        db.delete(bm)
        db.commit()
        return DSABookmarkToggle(bookmarked=False)
    else:
        new_bm = DSAQuestionBookmark(user_id=current_user.id, question_id=question_id)
        db.add(new_bm)
        db.commit()
        return DSABookmarkToggle(bookmarked=True)

@router.post("/ai/generate", response_model=DSAQuestionDetailOut)
async def ai_generate_company_dsa_question(
    req: DSAGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Use local Ollama to generate an authentic company-tailored DSA interview question
    adhering to the 25 standard DSA topics, and add it to the bank.
    """
    question = await dsa_ai.generate_company_dsa_question(
        db=db,
        company_name=req.company_name,
        topic=req.topic,
        difficulty=req.difficulty,
        experience_level=req.experience_level or "Entry/Mid-level",
        focus_area=req.focus_area,
    )

    # Return as full detail
    comp_assocs = (
        db.query(DSAQuestionCompany, Company)
        .join(Company, DSAQuestionCompany.company_id == Company.id)
        .filter(DSAQuestionCompany.question_id == question.id)
        .all()
    )
    companies_simple = [
        DSAQuestionSimpleCompany(
            id=c.id,
            name=c.name,
            slug=c.slug,
            frequency_weight=qc.frequency_weight,
        )
        for qc, c in comp_assocs
    ]

    return DSAQuestionDetailOut(
        id=question.id,
        title=question.title,
        slug=question.slug,
        description=question.description,
        difficulty=question.difficulty,
        topic=question.topic,
        constraints=question.constraints,
        examples=question.examples,
        expected_approach=question.expected_approach,
        solution=question.solution,
        time_complexity=question.time_complexity,
        space_complexity=question.space_complexity,
        source_type=question.source_type,
        source_url=question.source_url,
        tags=question.tags,
        interview_frequency=question.interview_frequency,
        created_at=question.created_at,
        updated_at=question.updated_at,
        companies=companies_simple,
        status="unsolved",
        is_bookmarked=False,
        attempts_count=0,
        user_notes=None,
        user_code=None,
    )

@router.post("/ai/hint", response_model=DSAHintResponse)
async def get_progressive_hint(
    req: DSAHintRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Request 3-tiered progressive hints:
    1: Conceptual nudge
    2: Data structure recommendation
    3: Algorithmic walkthrough (without direct code)
    """
    q = db.query(DSAQuestion).filter(DSAQuestion.id == req.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    hint_res = await dsa_ai.get_progressive_hint(
        question=q,
        hint_level=req.hint_level,
        candidate_thoughts=req.candidate_thoughts,
    )
    return DSAHintResponse(**hint_res)

@router.post("/ai/analyze-solution", response_model=DSAAnalyzeResponse)
async def analyze_dsa_solution(
    req: DSAAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Analyze candidate's DSA code or algorithmic approach for correctness,
    time & space complexity, and edge case coverage.
    """
    q = db.query(DSAQuestion).filter(DSAQuestion.id == req.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    analysis = await dsa_ai.analyze_solution(
        question=q,
        code_or_approach=req.code_or_approach,
        language=req.language or "python",
    )
    return DSAAnalyzeResponse(**analysis)

@router.post("/admin/import", response_model=DSAImportStats)
def trigger_dataset_import(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Import or refresh DSA questions from open-source GitHub datasets."""
    stats = import_company_dsa_questions(db, max_per_company=50)
    return DSAImportStats(
        imported_questions=stats.get("questions_imported", 0),
        company_mappings=stats.get("associations_created", 0),
        errors=stats.get("errors", []),
        summary=stats,
    )
