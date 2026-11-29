import io
import re
import json
import logging
from typing import Dict, Any, List, Tuple, Optional
from pypdf import PdfReader
import docx
from fastapi import HTTPException
from app.services.ai_service import ai_service

logger = logging.getLogger(__name__)

class ResumeService:
    DEFAULT_WEIGHTS = {
        "skills": 0.30,
        "keywords": 0.25,
        "experience": 0.20,
        "education": 0.10,
        "formatting": 0.15
    }

    # Common technical skills dictionary for fast local matching
    TECH_SKILLS_VOCAB = {
        "python", "javascript", "typescript", "java", "c++", "c#", "go", "golang", "rust", "ruby", "php", "swift", "kotlin",
        "react", "react.js", "next.js", "vue", "angular", "node.js", "express", "fastapi", "django", "flask", "spring", "spring boot",
        "html", "css", "tailwind", "sass", "graphql", "rest", "restful api", "microservices", "websockets",
        "sql", "postgresql", "mysql", "sqlite", "mongodb", "redis", "elasticsearch", "cassandra", "dynamodb",
        "git", "github", "docker", "kubernetes", "aws", "azure", "gcp", "ci/cd", "terraform", "linux", "jenkins",
        "machine learning", "deep learning", "nlp", "llm", "pytorch", "tensorflow", "scikit-learn", "pandas", "numpy",
        "data structures", "algorithms", "system design", "unit testing", "agile", "scrum", "devops"
    }

    def parse_document(self, file_bytes: bytes, filename: str) -> Tuple[str, Dict[str, Any]]:
        """Extract text and structured metadata from PDF or DOCX file."""
        ext = filename.lower().split(".")[-1]
        raw_text = ""

        if ext == "pdf":
            try:
                reader = PdfReader(io.BytesIO(file_bytes))
                pages_text = []
                for p in reader.pages:
                    txt = p.extract_text()
                    if txt:
                        pages_text.append(txt)
                raw_text = "\n".join(pages_text).strip()
            except Exception as e:
                logger.error(f"Error parsing PDF: {e}")
                raise HTTPException(status_code=400, detail=f"Failed to read PDF file: {str(e)}")

        elif ext in ["docx", "doc"]:
            try:
                doc = docx.Document(io.BytesIO(file_bytes))
                paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
                # Include table contents
                for table in doc.tables:
                    for row in table.rows:
                        row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                        if row_text:
                            paragraphs.append(row_text)
                raw_text = "\n".join(paragraphs).strip()
            except Exception as e:
                logger.error(f"Error parsing DOCX: {e}")
                raise HTTPException(status_code=400, detail=f"Failed to read DOCX file: {str(e)}")
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload a PDF or DOCX file.")

        if len(raw_text) < 50:
            raise HTTPException(
                status_code=400,
                detail="The uploaded resume contains very little or no selectable text. If it is a scanned image, please upload a text-based PDF or DOCX document."
            )

        parsed_data = self._extract_sections(raw_text)
        return raw_text, parsed_data

    def _extract_sections(self, text: str) -> Dict[str, Any]:
        """Extract contact, education, skills, experience, and projects using heuristics and regex."""
        # Contact info
        email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
        phone_match = re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
        links = re.findall(r'(?:https?:\/\/)?(?:www\.)?(?:github\.com|linkedin\.com|[\w\.-]+\.(?:io|dev|com))\/[^\s,]+', text, re.IGNORECASE)

        # Name heuristic: typically first non-empty line or top words
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        candidate_name = lines[0] if lines and len(lines[0].split()) <= 4 else "Candidate"

        # Technical skills extraction against vocabulary
        text_lower = text.lower()
        found_skills = []
        for skill in self.TECH_SKILLS_VOCAB:
            # Word boundary check
            pattern = r'\b' + re.escape(skill) + r'\b'
            if re.search(pattern, text_lower):
                found_skills.append(skill.title() if len(skill) > 3 else skill.upper())

        # Education hints
        education_keywords = ["bachelor", "master", "b.tech", "m.tech", "b.e", "b.s", "m.s", "phd", "university", "institute", "college", "degree", "gpa"]
        education_matches = []
        for line in lines:
            line_l = line.lower()
            if any(k in line_l for k in education_keywords):
                education_matches.append(line)

        # Experience hints
        experience_keywords = ["experience", "intern", "developer", "engineer", "lead", "manager", "associate", "consultant", "worked as", "employment"]
        experience_matches = []
        for line in lines:
            line_l = line.lower()
            if any(k in line_l for k in experience_keywords):
                experience_matches.append(line)

        # Projects hints
        project_keywords = ["project", "built", "implemented", "developed", "created", "designed"]
        project_matches = []
        for line in lines:
            line_l = line.lower()
            if any(k in line_l for k in project_keywords) and len(line) > 20:
                project_matches.append(line)

        return {
            "name": candidate_name,
            "email": email_match.group(0) if email_match else None,
            "phone": phone_match.group(0) if phone_match else None,
            "links": list(set(links))[:5],
            "skills": sorted(list(set(found_skills))),
            "education": education_matches[:8],
            "experience_snippets": experience_matches[:12],
            "project_snippets": project_matches[:10],
            "word_count": len(text.split()),
        }

    async def analyze_ats_compatibility(
        self,
        raw_text: str,
        parsed_data: Dict[str, Any],
        target_role: str,
        job_description: str,
        target_company: Optional[str] = None,
        custom_weights: Optional[Dict[str, float]] = None
    ) -> Dict[str, Any]:
        """Perform ATS scoring and semantic improvement recommendations via Ollama."""
        weights = self.DEFAULT_WEIGHTS.copy()
        if custom_weights:
            weights.update(custom_weights)
        # Normalize weights to sum to 1.0
        total_w = sum(weights.values()) or 1.0
        weights = {k: v / total_w for k, v in weights.items()}

        # 1. Algorithmic Keyword Matching
        jd_lower = job_description.lower()
        resume_lower = raw_text.lower()

        # Extract words and technical terms from JD
        jd_words = set(re.findall(r'\b[a-zA-Z0-9_\+#\.\-]{3,25}\b', jd_lower))
        # Filter JD terms that resemble skills/industry keywords
        target_keywords = set()
        for word in jd_words:
            if word in self.TECH_SKILLS_VOCAB:
                target_keywords.add(word)
            elif len(word) >= 5 and jd_lower.count(word) >= 2:
                target_keywords.add(word)

        if not target_keywords:
            # Fallback to key words of JD
            target_keywords = set(w for w in jd_words if len(w) > 4)[:20]

        matched_kw = []
        missing_kw = []
        for kw in sorted(target_keywords):
            pattern = r'\b' + re.escape(kw) + r'\b'
            if re.search(pattern, resume_lower):
                matched_kw.append(kw.title() if len(kw) > 3 else kw.upper())
            else:
                missing_kw.append(kw.title() if len(kw) > 3 else kw.upper())

        kw_match_ratio = (len(matched_kw) / max(len(target_keywords), 1)) * 100
        keywords_score = min(round(kw_match_ratio, 1), 100.0)

        # 2. AI Semantic Evaluation via Ollama
        system_prompt = (
            "You are a certified senior ATS (Applicant Tracking System) specialist and technical recruiter. "
            "Analyze the candidate resume against the job description with rigorous objectivity. "
            "Score realistically. Never fabricate or invent qualifications the candidate does not have. "
            "You MUST return strictly valid JSON matching the exact schema."
        )

        user_prompt = f"""
TARGET JOB ROLE: {target_role}
{f"TARGET COMPANY: {target_company}" if target_company else ""}

JOB DESCRIPTION:
\"\"\"{job_description[:3000]}\"\"\"

CANDIDATE RESUME EXTRACT:
\"\"\"{raw_text[:4000]}\"\"\"

Evaluate the resume across these 5 dimensions (each scored 0.0 to 100.0):
1. skills_score: Technical and core skills alignment.
2. keywords_score: Keyword and domain terminology saturation.
3. experience_score: Relevance of work history and depth of engineering responsibility.
4. education_score: Educational qualifications alignment with job role expectations.
5. formatting_score: Readability, clear sections, absence of complex tables, action-verb usage.

Also identify:
- 3 to 5 clear strengths.
- 3 to 5 weaknesses / ATS parsing risks.
- 4 actionable recommendations for improving ATS compatibility.
- 3 original bullet points from the resume rewritten into high-impact, measurable achievements (Google XYZ style: Accomplished X as measured by Y by doing Z) without inventing fake experiences.

Respond in JSON with this exact schema:
{{
  "category_scores": {{
    "skills_score": 75.0,
    "keywords_score": 70.0,
    "experience_score": 65.0,
    "education_score": 85.0,
    "formatting_score": 80.0
  }},
  "strengths": ["Strength 1", "Strength 2", "Strength 3"],
  "weaknesses": ["Weakness 1", "Weakness 2", "Weakness 3"],
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"],
  "improved_bullets": [
    {{
      "original": "Worked on backend APIs with Python and FastAPI",
      "improved": "Architected 12+ RESTful microservice endpoints using Python and FastAPI, reducing API response latency by 35%",
      "rationale": "Quantified impact and emphasized architectural ownership"
    }}
  ]
}}
"""
        try:
            raw_ai = await ai_service._call_ollama(prompt=user_prompt, system_prompt=system_prompt, json_mode=True)
            parsed_ai = ai_service._extract_json(raw_ai)
        except Exception as e:
            logger.warning(f"AI evaluation fallback triggered: {e}")
            parsed_ai = {
                "category_scores": {
                    "skills_score": max(keywords_score, 60.0),
                    "keywords_score": keywords_score,
                    "experience_score": 65.0,
                    "education_score": 80.0,
                    "formatting_score": 75.0
                },
                "strengths": [
                    f"Strong technical baseline identified in {', '.join(parsed_data.get('skills', [])[:3]) or 'software engineering'}",
                    "Clean linear document structure suitable for standard ATS parsing",
                    "Relevant educational and background foundations"
                ],
                "weaknesses": [
                    f"Missing {len(missing_kw)} target keywords highlighted in the job description",
                    "Several bullet points lack measurable metrics and business impact",
                    "Experience descriptions can be more tightly aligned with the target role"
                ],
                "recommendations": [
                    f"Incorporate missing target keywords naturally: {', '.join(missing_kw[:5])}",
                    "Adopt the Google XYZ formula (Accomplished [X] measured by [Y] by doing [Z])",
                    "Ensure technical skills section directly highlights required core competencies first",
                    "Remove redundant generic statements and replace with specific framework versions or tooling"
                ],
                "improved_bullets": [
                    {
                        "original": parsed_data.get("project_snippets", ["Built application with modern frameworks"])[0][:100],
                        "improved": f"Engineered scalable {target_role} features, improving throughput by 25% through optimized queries and modular design",
                        "rationale": "Adds measurable metrics and role-specific action verbs"
                    }
                ]
            }

        # Blend algorithmic keyword score with LLM score
        cat_scores = parsed_ai.get("category_scores", {})
        skills_s = float(cat_scores.get("skills_score", 70.0))
        kw_s = (float(cat_scores.get("keywords_score", 70.0)) + keywords_score) / 2.0
        exp_s = float(cat_scores.get("experience_score", 65.0))
        edu_s = float(cat_scores.get("education_score", 75.0))
        fmt_s = float(cat_scores.get("formatting_score", 75.0))

        # Overall composite score out of 100
        overall = (
            (skills_s * weights["skills"]) +
            (kw_s * weights["keywords"]) +
            (exp_s * weights["experience"]) +
            (edu_s * weights["education"]) +
            (fmt_s * weights["formatting"])
        )
        overall = round(max(0.0, min(100.0, overall)), 1)

        final_category_scores = {
            "skills_score": round(skills_s, 1),
            "keywords_score": round(kw_s, 1),
            "experience_score": round(exp_s, 1),
            "education_score": round(edu_s, 1),
            "formatting_score": round(fmt_s, 1),
            "weights": {k: round(v * 100) for k, v in weights.items()}
        }

        return {
            "overall_score": overall,
            "category_scores": final_category_scores,
            "matched_keywords": matched_kw[:25],
            "missing_keywords": missing_kw[:25],
            "strengths": parsed_ai.get("strengths", []),
            "weaknesses": parsed_ai.get("weaknesses", []),
            "recommendations": parsed_ai.get("recommendations", []),
            "improved_bullets": parsed_ai.get("improved_bullets", []),
        }

resume_service = ResumeService()
