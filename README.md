# InterviewPrep AI — Modern AI Interview Preparation System with Notes

> **"Prepare Smarter. Interview Better."**

**InterviewPrep AI** is an AI-powered, full-stack web application designed for students, fresh graduates, and experienced engineers preparing for technical and HR interviews.

Featuring local LLM inference via **Ollama**, an interactive rubric-based interview practice simulator, Notion-inspired smart study notes, and real database-driven progress analytics.

---

## 🚀 Key Highlights & Architecture

- **Clean SaaS UI/UX**: Inspired by Linear, Notion, and Vercel. Light and dark theme modes, smooth transitions, responsive layout across desktop, tablet, and mobile.
- **Resume Analyzer & ATS Compatibility Scoring**: Local parsing of PDF and Word (.docx) resumes. Algorithmic and semantic scoring across 5 weighted dimensions (Skills 30%, Keywords 25%, Experience 20%, Education 10%, Formatting 15%) with side-by-side Google XYZ bullet point rewrites and missing keyword highlights.
- **Voice-Based AI Mock Interviewer**: Interactive live voice simulation utilizing browser-native Web Speech APIs (`SpeechRecognition` / `SpeechSynthesis`) supporting English (India), Hindi (India), and Kannada (India). Probes candidate answers with dynamic follow-ups, adaptive difficulty, and evaluates across 6 competencies.
- **Integrated Personalized Roadmap**: Unifies resume skill gaps and voice interview weaknesses into high-impact practice topics and milestones.
- **Local AI Engine**: Powered by **Ollama** (default `qwen3:8b` / `gemma3`) — zero external cloud costs or interview privacy leaks. Configurable via `.env` or in-app System Settings.
- **Interactive Practice Mode**: Question-by-question mock interview simulation with real-time AI evaluation across 5 metrics (Overall Score /10, Technical Accuracy, Relevance, Completeness, Clarity), actionable suggestions, and exemplary model answers.
- **AI Study Notes**: Notion-style editor with tag filtering, category management, pinning, and 5 AI tools (*Summarize*, *Explain Concepts*, *Bullet Points*, *Generate 5 Interview Qs*, *Revision Cheat Sheet*).
- **Accurate Analytics**: Real database metrics for score trajectories, topic breakdowns, difficulty trends, and prioritized AI action plans.
- **Robust Security**: bcrypt password hashing, JWT session authentication, protected routes, and user-level data isolation.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React.js 18 + TypeScript + Vite
- **Styling**: Tailwind CSS + custom glassmorphism and Linear-inspired design tokens
- **Icons**: Lucide React
- **HTTP Client**: Axios with JWT interceptors
- **Theme**: Dark and Light mode toggle with localStorage persistence

### Backend
- **Framework**: Python 3.13 + FastAPI
- **ORM & DB**: SQLAlchemy ORM with SQLite (PostgreSQL migration ready via `DATABASE_URL`)
- **Authentication**: JWT (`pyjwt`) + bcrypt password hashing
- **Schemas**: Pydantic v2 with strict type validation
- **AI Inference Layer**: Ollama local HTTP API client (`httpx`) with structured JSON schema outputs and graceful offline fallback handling

---

## 📂 Project Directory Structure

```
D:\SDF_AI_INTERVIER\
├── backend/
│   ├── app/
│   │   ├── api/             # REST endpoints (auth, users, dashboard, questions, practice, notes, progress, bookmarks, system)
│   │   ├── core/            # Config, database engine, security (JWT, bcrypt)
│   │   ├── models/          # SQLAlchemy models (User, Preference, Question, PracticeSession, Answer, Note, Bookmark)
│   │   ├── schemas/         # Pydantic validation schemas
│   │   ├── services/        # Ollama AI service layer with structured prompt engineering
│   │   └── main.py          # FastAPI application entry & database table initialization
│   ├── requirements.txt     # Python backend dependencies
│   ├── .env.example         # Environment template
│   ├── .env                 # Active environment settings
│   ├── seed.py              # Database seeding script with demo account & foundational questions
│   └── run.py               # Uvicorn server launcher
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components (ScoreGauge, Badge, Modal) & Layouts (Navbar, Sidebar, AppLayout)
│   │   ├── context/         # AuthContext, ThemeContext
│   │   ├── pages/           # Landing, Login, Register, Dashboard, RoleSelection, QuestionGenerator, Practice, Notes, Progress, QuestionBank, Settings
│   │   ├── services/        # Typed API service wrappers
│   │   ├── types/           # TypeScript interfaces & types
│   │   ├── App.tsx          # Application router & navigation
│   │   ├── main.tsx         # React mount point
│   │   └── index.css        # Tailwind directives & styles
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
└── README.md
```

---

## ⚡ Quickstart Instructions

### Prerequisites
1. **Node.js** (v18+) and **npm**
2. **Python** (v3.10+)
3. **Ollama** installed on your machine ([https://ollama.com](https://ollama.com))

---

### Step 1: Start Ollama & Pull the AI Model

Open a terminal and start the Ollama daemon:
```bash
ollama serve
```

In a separate terminal, pull the default recommended model:
```bash
ollama pull qwen3:8b
```
*(Alternatively, you can use any installed model such as `llama3.2`, `mistral`, or `phi3` by updating the model name in Settings or `.env`)*

---

### Step 2: Run the Backend

Navigate to `backend` and activate the virtual environment:
```powershell
cd D:\SDF_AI_INTERVIER\backend

# Activate existing venv
.\venv\Scripts\Activate.ps1

# (Optional) Run seed script to load demo user and initial questions
python seed.py

# Start FastAPI server
python run.py
```
Backend API will start at **http://127.0.0.1:8000**  
Interactive API Docs (Swagger UI): **http://127.0.0.1:8000/docs**

---

### Step 3: Run the Frontend

Open another terminal and start the Vite development server:
```powershell
cd D:\SDF_AI_INTERVIER\frontend

npm run dev
```
Open **http://localhost:5173** in your browser.

---

## 🔑 Demo Account Credentials

You can test with the pre-seeded account or register a new one:
- **Email**: `demo@interviewprep.ai`
- **Password**: `password123`

*(On the login page, you can also click the quick one-click demo autofill button).*

---

## 🧠 AI Prompt Engineering & Fallback Resilience

The backend AI service layer in `backend/app/services/ai_service.py` is isolated and encapsulates 7 dedicated functions:
1. `generate_interview_questions()`: Generates schema-constrained JSON questions for specific job roles and seniority tiers.
2. `evaluate_interview_answer()`: Objective 5-dimension rubric grading out of 10, pinpointing missing concepts, misconceptions, and crafting model answers.
3. `generate_study_notes()`: Produces structured markdown notes on any computer science or behavioral topic.
4. `process_note_action()`: Summarizes, explains difficult concepts, extracts bullet points, generates interview questions, and creates revision cheat sheets.
5. `generate_progress_recommendations()`: Synthesizes high-impact action plans from actual low-scoring topics.
6. `check_health()`: Diagnostic probe of local Ollama availability and installed models.

If Ollama is stopped or unavailable, the application gracefully surfaces informative error notifications and offline indicators without crashing or exposing stack traces.
