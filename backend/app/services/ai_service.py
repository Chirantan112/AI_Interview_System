import json
import logging
import re
from typing import List, Dict, Any, Optional
import httpx
from fastapi import HTTPException
from app.core.config import settings
from app.schemas.question import GeneratedQuestionItem
from app.schemas.practice import AIEvaluationResult
from app.schemas.progress import Recommendation

logger = logging.getLogger(__name__)

class AIService:
    def __init__(self, base_url: Optional[str] = None, model: Optional[str] = None):
        self.base_url = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
        self.model = model or settings.OLLAMA_MODEL
        self.timeout = float(settings.OLLAMA_TIMEOUT_SECONDS)

    async def check_health(self) -> Dict[str, Any]:
        """Check if Ollama server is running and which models are installed."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    data = res.json()
                    models = [m.get("name") for m in data.get("models", [])]
                    model_found = any(self.model in m or m in self.model for m in models)
                    return {
                        "is_connected": True,
                        "base_url": self.base_url,
                        "active_model": self.model,
                        "available_models": models,
                        "message": "Connected to Ollama" if model_found else f"Ollama is running, but active model '{self.model}' may not be downloaded yet."
                    }
                return {
                    "is_connected": False,
                    "base_url": self.base_url,
                    "active_model": self.model,
                    "available_models": [],
                    "message": f"Ollama responded with HTTP {res.status_code}"
                }
        except httpx.ConnectError:
            return {
                "is_connected": False,
                "base_url": self.base_url,
                "active_model": self.model,
                "available_models": [],
                "message": f"Could not connect to Ollama at {self.base_url}. Ensure Ollama is running ('ollama serve')."
            }
        except Exception as e:
            return {
                "is_connected": False,
                "base_url": self.base_url,
                "active_model": self.model,
                "available_models": [],
                "message": f"Ollama connection check failed: {str(e)}"
            }

    async def _call_ollama(self, prompt: str, system_prompt: str, json_mode: bool = True) -> str:
        """Call Ollama /api/generate with robust timeout and error handling."""
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": system_prompt,
            "stream": False,
            "options": {
                "temperature": 0.4,
                "top_p": 0.9,
            }
        }
        if json_mode:
            payload["format"] = "json"

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(f"{self.base_url}/api/generate", json=payload)
                if response.status_code != 200:
                    if response.status_code == 404:
                        raise HTTPException(
                            status_code=503,
                            detail=f"Ollama model '{self.model}' is not installed. Run 'ollama pull {self.model}' or configure an available model."
                        )
                    raise HTTPException(
                        status_code=502,
                        detail=f"Ollama returned error status {response.status_code}: {response.text}"
                    )
                
                result = response.json()
                raw_text = result.get("response", "").strip()
                if not raw_text:
                    raise HTTPException(
                        status_code=502,
                        detail="Received empty response from AI model. Please try again."
                    )
                return raw_text
        except httpx.ConnectError:
            raise HTTPException(
                status_code=503,
                detail=f"Unable to reach local Ollama server at {self.base_url}. Please ensure Ollama is installed and running ('ollama serve')."
            )
        except httpx.TimeoutException:
            raise HTTPException(
                status_code=504,
                detail=f"AI model inference timed out after {self.timeout}s. The model may be loading or under high resource strain."
            )
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Unexpected AI error: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to communicate with AI engine: {str(e)}"
            )

    def _extract_json(self, text: str) -> Any:
        """Safely parse JSON from LLM output, extracting from markdown code fences if necessary."""
        cleaned = text.strip()
        # Remove markdown fences if present
        if cleaned.startswith("```json"):
            cleaned = cleaned[7:]
        elif cleaned.startswith("```"):
            cleaned = cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            # Fallback: search for first { ... } or [ ... ]
            json_match = re.search(r'(\{.*\}|\[.*\])', cleaned, re.DOTALL)
            if json_match:
                try:
                    return json.loads(json_match.group(0))
                except Exception:
                    pass
            raise HTTPException(
                status_code=502,
                detail="AI model returned an unparseable response structure. Please retry."
            )

    async def generate_interview_questions(
        self,
        job_role: str,
        category: str,
        difficulty: str = "Medium",
        count: int = 3,
        specific_topic: Optional[str] = None
    ) -> List[GeneratedQuestionItem]:
        system_prompt = (
            "You are an expert technical interviewer and hiring manager. "
            "Generate high-quality, realistic interview questions tailored to the specified job role, category, and difficulty. "
            "You MUST respond strictly with a valid JSON object matching the requested schema without any markdown commentary."
        )

        topic_instruction = f" Focusing specifically on: {specific_topic}." if specific_topic else ""
        user_prompt = f"""
Generate {count} distinct interview questions for:
- Job Role: {job_role}
- Category: {category}
- Difficulty Level: {difficulty}{topic_instruction}

Respond with JSON in this exact structure:
{{
  "questions": [
    {{
      "question_text": "Detailed question text here",
      "category": "{category}",
      "topic": "Specific subtopic/skill name",
      "difficulty": "{difficulty}",
      "key_concepts": ["Concept 1", "Concept 2", "Concept 3"]
    }}
  ]
}}
Ensure the questions test practical understanding and are free of generic placeholders.
"""
        raw_output = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
        parsed = self._extract_json(raw_output)

        items: List[GeneratedQuestionItem] = []
        raw_list = parsed.get("questions", []) if isinstance(parsed, dict) else parsed
        for item in raw_list:
            try:
                items.append(GeneratedQuestionItem(
                    question_text=item.get("question_text", ""),
                    category=item.get("category", category),
                    topic=item.get("topic", specific_topic or category),
                    difficulty=item.get("difficulty", difficulty),
                    key_concepts=item.get("key_concepts", [])
                ))
            except Exception as e:
                logger.warning(f"Error parsing question item: {e}")
                continue

        if not items:
            raise HTTPException(
                status_code=502,
                detail="AI model did not return any valid questions. Please try again."
            )
        return items

    async def evaluate_interview_answer(
        self,
        question_text: str,
        job_role: str,
        difficulty: str,
        user_answer: str,
        key_concepts: Optional[str] = None
    ) -> AIEvaluationResult:
        system_prompt = (
            "You are a strict, constructive, senior technical and behavioral interviewer evaluating a candidate's answer. "
            "Score realistically out of 10. Do not give high scores to vague, superficial, or incorrect answers. "
            "Provide educational, actionable feedback and an exemplary model answer. "
            "You MUST respond strictly with a valid JSON object matching the requested format."
        )

        user_prompt = f"""
Evaluate this interview answer:
- Target Job Role: {job_role}
- Difficulty: {difficulty}
- Interview Question: "{question_text}"
{f"- Expected Key Concepts: {key_concepts}" if key_concepts else ""}
- Candidate Answer:
\"\"\"{user_answer}\"\"\"

Provide an objective evaluation. Return JSON with this exact schema:
{{
  "overall_score": 7.5,
  "technical_accuracy": 7.0,
  "relevance": 8.0,
  "completeness": 6.5,
  "clarity": 8.5,
  "feedback": "Comprehensive summary of strengths and areas to develop",
  "missing_concepts": ["Concept A", "Concept B"],
  "mistakes": ["Identified inaccuracy or gap"],
  "suggestions": ["Specific tip for improvement"],
  "improved_answer": "Complete, senior-level model answer that demonstrates excellence"
}}
All scores must be numbers between 0.0 and 10.0.
"""
        raw_output = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
        parsed = self._extract_json(raw_output)

        try:
            return AIEvaluationResult(
                overall_score=float(parsed.get("overall_score", 5.0)),
                technical_accuracy=float(parsed.get("technical_accuracy", 5.0)),
                relevance=float(parsed.get("relevance", 5.0)),
                completeness=float(parsed.get("completeness", 5.0)),
                clarity=float(parsed.get("clarity", 5.0)),
                feedback=str(parsed.get("feedback", "No feedback provided.")),
                missing_concepts=list(parsed.get("missing_concepts", [])),
                mistakes=list(parsed.get("mistakes", [])),
                suggestions=list(parsed.get("suggestions", [])),
                improved_answer=str(parsed.get("improved_answer", "No model answer provided."))
            )
        except Exception as e:
            logger.error(f"Error structuring AI evaluation result: {e}")
            raise HTTPException(
                status_code=502,
                detail="Unable to format AI answer evaluation. Please try again."
            )

    async def generate_study_notes(self, topic: str, category: str, depth: str = "comprehensive") -> Dict[str, Any]:
        system_prompt = (
            "You are an expert computer science educator and interview coach. "
            "Generate structured, in-depth, high-yield study notes suitable for technical interview preparation. "
            "Use clear headings, explanations, code or conceptual examples, and key interview takeaways. "
            "Respond in JSON format."
        )

        user_prompt = f"""
Generate structured interview study notes for:
- Topic: {topic}
- Category: {category}
- Format: {depth}

Respond in JSON with this structure:
{{
  "title": "Clear, professional title for the study note",
  "content": "Full markdown-formatted study notes with headers (##, ###), bullet points, explanations, code blocks if relevant, and interview tips.",
  "category": "{category}",
  "tags": ["tag1", "tag2", "tag3"]
}}
"""
        raw_output = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
        parsed = self._extract_json(raw_output)

        tags = parsed.get("tags", [])
        tags_str = ", ".join(tags) if isinstance(tags, list) else str(tags)

        return {
            "title": parsed.get("title", f"Study Notes: {topic}"),
            "content": parsed.get("content", f"### {topic}\n\nComprehensive notes generated for {category}."),
            "category": parsed.get("category", category),
            "tags": tags_str
        }

    async def process_note_action(self, action: str, content: str, context: Optional[str] = None) -> Dict[str, Any]:
        """Handles summarize, explain, bullet_points, generate_questions, and revision_summary."""
        prompts = {
            "summarize": "Summarize the following study notes concisely, retaining all critical interview-relevant takeaways and concepts.",
            "explain": "Explain any difficult or subtle concepts in the following content in an intuitive, beginner-to-advanced step-by-step manner with analogies where helpful.",
            "bullet_points": "Convert the following content into crisp, high-impact bullet points and key takeaways ideal for rapid revision.",
            "generate_questions": "Analyze the following study notes and generate 5 likely interview questions (with brief expected answers) that an interviewer would ask about this material.",
            "revision_summary": "Create a high-yield 'Interview Cheat Sheet' revision summary from this material, highlighting definitions, trade-offs, edge cases, and must-know formulas/patterns."
        }
        
        prompt_instruction = prompts.get(action, "Analyze and enhance the following study content.")

        system_prompt = (
            "You are an AI study assistant. Respond in JSON with a single key 'result' containing your markdown-formatted output."
        )

        user_prompt = f"""
{prompt_instruction}
{f"Context: {context}" if context else ""}

Content:
\"\"\"
{content}
\"\"\"

Respond in JSON:
{{
  "action": "{action}",
  "result": "Markdown formatted enhanced content here"
}}
"""
        raw_output = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
        parsed = self._extract_json(raw_output)
        return {
            "action": action,
            "result": parsed.get("result", raw_output)
        }

    async def generate_progress_recommendations(
        self,
        job_role: str,
        weak_topics: List[Dict[str, Any]],
        overall_avg: float
    ) -> List[Recommendation]:
        """Generate tailored AI recommendations based on user's actual practice performance."""
        system_prompt = (
            "You are an AI career mentor and interview strategist. "
            "Analyze the candidate's actual interview practice statistics and weak topics. "
            "Produce actionable, high-impact recommendations to improve their readiness. "
            "Respond strictly in JSON."
        )

        weak_topics_text = json.dumps(weak_topics, indent=2) if weak_topics else "No low-scoring topics detected yet."
        user_prompt = f"""
Candidate Profile:
- Desired Job Role: {job_role}
- Overall Average Practice Score: {overall_avg:.1f}/10
- Performance by Topic (including low scores):
{weak_topics_text}

Generate 3 to 4 specific, prioritized recommendations for improvement. Return JSON:
{{
  "recommendations": [
    {{
      "area": "Topic or Skill Name",
      "priority": "High",
      "reason": "Specific observation from practice history",
      "action_plan": "Concrete steps: practice questions, revise notes, study specific concepts"
    }}
  ]
}}
"""
        raw_output = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
        parsed = self._extract_json(raw_output)

        recs: List[Recommendation] = []
        raw_recs = parsed.get("recommendations", []) if isinstance(parsed, dict) else parsed
        for r in raw_recs:
            try:
                recs.append(Recommendation(
                    area=r.get("area", "Core Fundamentals"),
                    priority=r.get("priority", "Medium"),
                    reason=r.get("reason", "Needs reinforcement based on practice scores."),
                    action_plan=r.get("action_plan", "Practice more questions in this category and review study notes.")
                ))
            except Exception:
                continue

        if not recs:
            recs = [
                Recommendation(
                    area="Mock Interview Consistency",
                    priority="High",
                    reason="Regular practice is the strongest predictor of interview success.",
                    action_plan="Complete at least one full mock practice session per day."
                )
            ]
        return recs

    async def generate_opening_question(
        self,
        job_role: str,
        category: str,
        difficulty: str,
        company: Optional[str] = None,
        language: str = "en-IN"
    ) -> str:
        """Generate a realistic opening interview question in 1-2 spoken sentences."""
        company_ctx = f" at {company}" if company else ""
        system_prompt = (
            f"You are a professional, friendly, but rigorous technical/HR interviewer conducting a live voice interview for a {job_role} position{company_ctx}. "
            "Your output will be spoken directly via Text-to-Speech to the candidate. "
            "Keep your greeting and opening question concise (1 to 2 sentences maximum). "
            f"Language code requested: {language}. If en-IN, use natural professional English."
        )

        user_prompt = f"""
Category: {category}
Difficulty: {difficulty}
Job Role: {job_role}

Generate a concise opening greeting and initial interview question to kick off the session.
Respond in JSON:
{{
  "question": "Hello! Welcome to our {job_role} interview. To begin, could you introduce your experience with..."
}}
"""
        try:
            raw = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
            parsed = self._extract_json(raw)
            return parsed.get("question", f"Hello, welcome to your {job_role} interview. Could you start by walking me through a recent engineering challenge you solved?")
        except Exception as e:
            logger.warning(f"Fallback opening question: {e}")
            return f"Welcome! We are excited to discuss your background for the {job_role} role. To get started, could you summarize your core technical strengths and recent project experience?"

    async def generate_voice_interview_turn(
        self,
        job_role: str,
        category: str,
        difficulty: str,
        history: List[Dict[str, str]],
        current_answer: str,
        language: str = "en-IN"
    ) -> Dict[str, Any]:
        """Process candidate's spoken response and return next question or follow-up in 1-2 spoken sentences."""
        system_prompt = (
            f"You are an active interviewer conducting a real-time voice interview for a {job_role} position ({category} round, {difficulty} level). "
            "You listen to the candidate's answer and either ask a pointed follow-up (if the answer was superficial, vague, or interesting) or move to the next relevant question. "
            "IMPORTANT: Your response MUST be concise and conversational (1 to 2 sentences maximum) because it will be spoken out loud via text-to-speech. "
            "Do NOT give away the answer or provide lengthy commentary. Act like a real interviewer. "
            "Respond strictly in JSON."
        )

        # Build transcript context (last 4 turns)
        conversation_context = "\n".join([f"{h.get('speaker', 'Interviewer').title()}: {h.get('message', '')}" for h in history[-4:]])

        user_prompt = f"""
CONVERSATION SO FAR:
{conversation_context}

CANDIDATE JUST ANSWERED:
\"{current_answer}\"

Based on their response, generate the next conversational question or follow-up probe.
Respond in JSON:
{{
  "interviewer_question": "Concise spoken question or follow-up (1-2 sentences)",
  "is_followup": true,
  "quick_feedback": "Brief internal evaluation note of candidate's answer"
}}
"""
        try:
            raw = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
            parsed = self._extract_json(raw)
            return {
                "interviewer_question": parsed.get("interviewer_question", "Thank you. Moving forward, how do you approach diagnosing performance bottlenecks in production?"),
                "is_followup": bool(parsed.get("is_followup", False)),
                "quick_feedback": parsed.get("quick_feedback", "Answer acknowledged.")
            }
        except Exception as e:
            logger.warning(f"Voice turn fallback triggered: {e}")
            return {
                "interviewer_question": f"Understood. Continuing on {category}, can you describe how you handle edge cases and failure modes in that setup?",
                "is_followup": False,
                "quick_feedback": "Answer recorded."
            }

    async def evaluate_voice_interview(
        self,
        job_role: str,
        category: str,
        difficulty: str,
        transcripts: List[Dict[str, str]]
    ) -> Dict[str, Any]:
        """Generate comprehensive post-interview score & diagnostic evaluation from full transcript."""
        system_prompt = (
            "You are a senior hiring bar raiser and technical evaluator. "
            "Review the entire voice interview transcript between the interviewer and the candidate. "
            "Provide objective scoring across 6 key competencies: Technical Correctness, Relevance, Clarity, Communication, Answer Structure, and Problem Solving. "
            "Respond strictly in JSON format."
        )

        formatted_transcripts = "\n".join([f"[{t.get('speaker', '').upper()}]: {t.get('message', '')}" for t in transcripts])

        user_prompt = f"""
INTERVIEW ROLE: {job_role}
CATEGORY: {category}
DIFFICULTY: {difficulty}

FULL TRANSCRIPT:
\"\"\"{formatted_transcripts[:5000]}\"\"\"

Evaluate the candidate across:
- technical_correctness (0.0 to 10.0)
- relevance (0.0 to 10.0)
- clarity (0.0 to 10.0)
- communication (0.0 to 10.0)
- answer_structure (0.0 to 10.0)
- problem_solving (0.0 to 10.0)

Provide:
- overall_score (0.0 to 10.0)
- 3 clear candidate strengths
- 3 key weaknesses / gaps
- 3 actionable improvement tips
- 2 sample improved responses for moments where the candidate hesitated or gave incomplete answers.

Respond in JSON with this exact schema:
{{
  "overall_score": 7.5,
  "criteria_scores": {{
    "technical_correctness": 7.5,
    "relevance": 8.0,
    "clarity": 7.0,
    "communication": 8.5,
    "answer_structure": 7.0,
    "problem_solving": 7.0
  }},
  "strengths": ["Clear explanation of...", "Demonstrated hands-on familiarity with..."],
  "weaknesses": ["Could have articulated trade-offs more explicitly", "Hesitated on..."],
  "actionable_tips": ["Structure behavioral responses using STAR format", "Mention specific metrics when discussing project outcomes"],
  "sample_improvements": [
    {{
      "topic": "Architecture trade-offs",
      "model_response": "A stronger answer would highlight why Redis was chosen over Memcached, specifically noting persistence..."
    }}
  ]
}}
"""
        try:
            raw = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
            parsed = self._extract_json(raw)
            return {
                "overall_score": float(parsed.get("overall_score", 7.0)),
                "criteria_scores": parsed.get("criteria_scores", {
                    "technical_correctness": 7.0, "relevance": 7.5, "clarity": 7.0,
                    "communication": 7.5, "answer_structure": 7.0, "problem_solving": 7.0
                }),
                "strengths": parsed.get("strengths", ["Maintained conversational composure", "Direct answers to questions"]),
                "weaknesses": parsed.get("weaknesses", ["More depth on edge cases recommended", "Could structure answers with clearer takeaways"]),
                "actionable_tips": parsed.get("actionable_tips", ["Pause before answering to structure thoughts", "Back technical claims with real project examples"]),
                "sample_improvements": parsed.get("sample_improvements", [])
            }
        except Exception as e:
            logger.error(f"Voice interview evaluation error: {e}")
            return {
                "overall_score": 6.8,
                "criteria_scores": {
                    "technical_correctness": 6.8, "relevance": 7.0, "clarity": 6.5,
                    "communication": 7.2, "answer_structure": 6.5, "problem_solving": 6.8
                },
                "strengths": ["Engaged actively throughout the mock interview", "Clear verbal articulation"],
                "weaknesses": ["Pacing and depth on complex questions can be strengthened"],
                "actionable_tips": ["Review core architectural patterns and practice succinct answers"],
                "sample_improvements": []
            }

    async def generate_unified_roadmap(
        self,
        target_role: str,
        skill_gaps: List[str],
        voice_weaknesses: List[str],
        recent_scores: List[float]
    ) -> Dict[str, Any]:
        """Synthesize unified preparation roadmap connecting resume gaps and voice performance."""
        system_prompt = (
            "You are a principal technical career coach. "
            "Synthesize an integrated, actionable preparation roadmap combining ATS resume skill gaps and mock interview evaluation gaps. "
            "Create realistic milestones and high-yield topic recommendations. "
            "Respond strictly in JSON format."
        )

        user_prompt = f"""
TARGET ROLE: {target_role}
IDENTIFIED RESUME SKILL GAPS: {', '.join(skill_gaps) if skill_gaps else 'None specified'}
VOICE INTERVIEW WEAKNESSES: {', '.join(voice_weaknesses) if voice_weaknesses else 'None recorded'}
RECENT PRACTICE SCORES: {recent_scores if recent_scores else 'New candidate'}

Produce an integrated preparation roadmap. Return JSON:
{{
  "recommended_topics": [
    {{
      "topic": "Topic Name",
      "category": "Technical category",
      "priority": "High",
      "rationale": "Directly addresses identified gap"
    }}
  ],
  "action_plan": "Full markdown-formatted study and practice roadmap with Step 1 (Days 1-3), Step 2 (Days 4-7), and Step 3 (Days 8-14) milestones."
}}
"""
        try:
            raw = await self._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
            parsed = self._extract_json(raw)
            return {
                "recommended_topics": parsed.get("recommended_topics", []),
                "action_plan": parsed.get("action_plan", "### Integrated Preparation Roadmap\n\n1. Target foundational skill gaps.\n2. Practice mock questions.\n3. Conduct regular voice mock interviews.")
            }
        except Exception as e:
            logger.error(f"Roadmap generation fallback: {e}")
            return {
                "recommended_topics": [
                    {"topic": gap, "category": "Core Fundamentals", "priority": "High", "rationale": "Identified in resume or interview evaluation"}
                    for gap in skill_gaps[:5]
                ],
                "action_plan": "### 14-Day Preparation Roadmap\n\n- **Phase 1 (Days 1-4)**: Study and draft notes on missing technical skills.\n- **Phase 2 (Days 5-9)**: Complete 3 mock sessions in Practice Mode.\n- **Phase 3 (Days 10-14)**: Take full voice mock interview to build verbal fluency."
            }

ai_service = AIService()
