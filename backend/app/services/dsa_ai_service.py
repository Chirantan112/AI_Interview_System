import json
import logging
import re
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.services.ai_service import AIService
from app.models.dsa import (
    Company,
    DSAQuestion,
    DSAQuestionCompany,
    DSAQuestionSource,
)
from app.services.dsa_importer import slugify, VALID_TOPICS

logger = logging.getLogger(__name__)

class DSAAIService:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    async def generate_company_dsa_question(
        self,
        db: Session,
        company_name: str,
        topic: str,
        difficulty: str = "Medium",
        experience_level: str = "Entry/Mid-level",
        focus_area: Optional[str] = None,
    ) -> DSAQuestion:
        """
        Generates an original, high-quality DSA problem tailored to a target company's
        interview style using local Ollama, strictly adhering to the 25 standard DSA topics.
        """
        # Validate topic
        matched_topic = next((t for t in VALID_TOPICS if t.lower() == topic.lower()), None)
        if not matched_topic:
            matched_topic = "Arrays"

        # Validate difficulty
        difficulty = difficulty.capitalize()
        if difficulty not in ["Easy", "Medium", "Hard"]:
            difficulty = "Medium"

        company = db.query(Company).filter(Company.name.ilike(company_name)).first()
        if not company:
            # Create company if not found
            c_slug = slugify(company_name)
            company = Company(
                name=company_name,
                slug=c_slug,
                description=f"Company profile for {company_name}",
                color="#6366F1",
            )
            db.add(company)
            db.flush()

        system_prompt = (
            "You are a Principal Software Engineer and Technical Interviewer at FAANG/Tier-1 tech companies. "
            "Your task is to design an original, realistic Data Structures & Algorithms interview question. "
            "You must return ONLY a valid JSON object matching the requested schema. "
            "Never include markdown text outside the JSON."
        )

        prompt = f"""
Design a {difficulty} DSA interview question tailored for {company_name} interviews.
Target DSA Topic: {matched_topic}
Candidate Experience Level: {experience_level}
Additional Focus: {focus_area or 'General optimal problem-solving and scalability'}

Return a JSON object with this exact structure:
{{
  "title": "Creative, professional problem title",
  "description": "Comprehensive problem statement clearly defining input, output, constraints, and objective.",
  "difficulty": "{difficulty}",
  "topic": "{matched_topic}",
  "constraints": "List of constraints (e.g., 1 <= n <= 10^5, -10^9 <= nums[i] <= 10^9, etc.)",
  "examples": [
    {{
      "input": "Example 1 input",
      "output": "Example 1 output",
      "explanation": "Why this output is produced"
    }},
    {{
      "input": "Example 2 input",
      "output": "Example 2 output",
      "explanation": "Why this output is produced"
    }}
  ],
  "expected_approach": "Detailed high-level explanation of the optimal algorithmic approach without raw code.",
  "solution": "Clean, idiomatic Python solution with comments explaining the logic.",
  "time_complexity": "e.g., O(n log n)",
  "space_complexity": "e.g., O(n)",
  "interview_frequency": 75.0,
  "tags": ["{matched_topic}", "{difficulty}", "{company_name}", "AI-Generated"]
}}
"""
        raw_text = await self.ai._call_ollama(prompt, system_prompt, json_mode=True)
        data = self.ai._extract_json(raw_text)

        title = data.get("title", f"{company_name} {matched_topic} Practice Problem").strip()
        q_slug = slugify(f"{company_name}-{title}")
        
        # Ensure unique slug
        counter = 1
        original_slug = q_slug
        while db.query(DSAQuestion).filter(DSAQuestion.slug == q_slug).first():
            q_slug = f"{original_slug}-{counter}"
            counter += 1

        examples_json = json.dumps(data.get("examples", []))
        tags_str = ",".join(data.get("tags", [matched_topic, difficulty, company_name]))

        question = DSAQuestion(
            title=title,
            slug=q_slug,
            description=data.get("description", "Solve the algorithmic challenge using optimal data structures."),
            difficulty=difficulty,
            topic=matched_topic,
            constraints=data.get("constraints", "Standard constraints apply."),
            examples=examples_json,
            expected_approach=data.get("expected_approach", ""),
            solution=data.get("solution", ""),
            time_complexity=data.get("time_complexity", "O(n)"),
            space_complexity=data.get("space_complexity", "O(1)"),
            source_type="ai_generated",
            source_url=None,
            tags=tags_str,
            interview_frequency=float(data.get("interview_frequency", 70.0)),
        )
        db.add(question)
        db.flush()

        # Link to company
        assoc = DSAQuestionCompany(
            question_id=question.id,
            company_id=company.id,
            frequency_weight=float(data.get("interview_frequency", 70.0)),
            source_reference=f"Ollama AI Practice Generator ({company_name} Style)",
        )
        db.add(assoc)

        # Source record
        source_rec = DSAQuestionSource(
            question_id=question.id,
            repository_name="Local Ollama AI Generation Service",
            repository_url=None,
            license="User Local Practice Instance",
            attribution=f"Synthesized for {company_name} mock interview practice using {self.ai.model}",
        )
        db.add(source_rec)
        db.commit()
        db.refresh(question)

        return question

    async def get_progressive_hint(
        self,
        question: DSAQuestion,
        hint_level: int,
        candidate_thoughts: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Generates progressive 3-tier hints:
        Level 1: Conceptual nudge (key pattern or observation).
        Level 2: Data structure recommendation & state representation.
        Level 3: Algorithmic walkthrough (step-by-step logic, no direct code).
        """
        level_descriptions = {
            1: "Level 1 (Conceptual Direction): Provide a gentle high-level conceptual nudge or invariant observation. DO NOT reveal the exact data structure or algorithm.",
            2: "Level 2 (Data Structure Guidance): Recommend the most optimal data structure or mathematical technique and explain WHY it fits the problem constraints.",
            3: "Level 3 (Algorithmic Walkthrough): Outline the complete step-by-step algorithmic procedure, edge case considerations, and time/space trade-offs, but DO NOT provide full code solutions."
        }
        level_prompt = level_descriptions.get(hint_level, level_descriptions[1])

        system_prompt = (
            "You are an encouraging, world-class technical interview coach. "
            "Help the candidate arrive at the optimal solution on their own without spoiling the answer. "
            "Return ONLY a valid JSON object."
        )

        prompt = f"""
Candidate is practicing this DSA problem:
Title: {question.title}
Topic: {question.topic}
Difficulty: {question.difficulty}
Description: {question.description[:500]}
Expected Approach: {question.expected_approach or 'Optimal algorithmic solution'}

Requested Hint Tier:
{level_prompt}

Candidate's current thoughts or attempt:
{candidate_thoughts or 'Candidate is looking for guidance to start.'}

Return JSON with:
{{
  "hint_level": {hint_level},
  "title": "Short encouraging hint header (e.g. 'Key Invariant to Watch')",
  "hint": "The guidance tailored exactly to tier {hint_level}",
  "key_takeaway": "One sentence mental model rule for future similar problems"
}}
"""
        raw = await self.ai._call_ollama(prompt, system_prompt, json_mode=True)
        data = self.ai._extract_json(raw)
        return {
            "question_id": question.id,
            "hint_level": hint_level,
            "title": data.get("title", f"Hint Level {hint_level}"),
            "hint": data.get("hint", "Consider the time and space constraints to narrow down the optimal data structure."),
            "key_takeaway": data.get("key_takeaway", "Identify patterns from problem constraints before coding."),
        }

    async def analyze_solution(
        self,
        question: DSAQuestion,
        code_or_approach: str,
        language: str = "python",
    ) -> Dict[str, Any]:
        """
        Analyzes a candidate's submitted code or algorithmic approach:
        - Correctness against requirements
        - Time and space complexity estimation
        - Edge cases identified (e.g., empty array, overflow, negative values)
        - Optimization recommendations
        """
        system_prompt = (
            "You are a Senior Staff Engineer conducting a rigorous code review on a candidate's DSA interview answer. "
            "Be precise, constructive, and analytical. Return ONLY a valid JSON object."
        )

        prompt = f"""
Problem: {question.title} ({question.topic}, {question.difficulty})
Expected Optimal Complexity: Time: {question.time_complexity}, Space: {question.space_complexity}

Candidate's Submitted Code / Approach ({language}):
```
{code_or_approach}
```

Evaluate this submission thoroughly. Return JSON with:
{{
  "is_optimal": true or false,
  "estimated_time_complexity": "e.g. O(n log n)",
  "estimated_space_complexity": "e.g. O(1)",
  "correctness_feedback": "Detailed review of logic, edge case handling, and whether it solves the problem correctly.",
  "edge_cases_identified": [
    "Edge case 1 (e.g. Empty input / null pointer)",
    "Edge case 2 (e.g. Duplicate elements or negative values)"
  ],
  "optimization_suggestions": [
    "Concrete actionable recommendation 1",
    "Concrete actionable recommendation 2"
  ],
  "refined_code_or_approach": "Cleaner, idiomatic code or refined pseudo-code demonstrating the optimal solution."
}}
"""
        raw = await self.ai._call_ollama(prompt, system_prompt, json_mode=True)
        data = self.ai._extract_json(raw)
        return {
            "question_id": question.id,
            "is_optimal": bool(data.get("is_optimal", False)),
            "estimated_time_complexity": data.get("estimated_time_complexity", "O(n)"),
            "estimated_space_complexity": data.get("estimated_space_complexity", "O(1)"),
            "correctness_feedback": data.get("correctness_feedback", "Approach received and reviewed."),
            "edge_cases_identified": data.get("edge_cases_identified", []),
            "optimization_suggestions": data.get("optimization_suggestions", []),
            "refined_code_or_approach": data.get("refined_code_or_approach", ""),
        }
