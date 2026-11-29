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

ai_service = AIService()
