# InterviewPrep AI — System Architecture Specification

## 1. High-Level Architecture Overview

**InterviewPrep AI** is designed as a decoupled, multi-tier client-server architecture with an isolated local AI inference engine. It separates user interface presentation, business logic orchestration, database persistence, and local Large Language Model (LLM) execution.

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend Client (React + TypeScript + Vite)"]
        UI["Modern SaaS UI (Tailwind CSS)"]
        State["State Management (AuthContext, ThemeContext)"]
        APIClient["Axios Service Layer (JWT Interceptors)"]
        UI --> State
        State --> APIClient
    end

    subgraph ServerLayer["Backend API Server (FastAPI + Python 3.13)"]
        Router["FastAPI REST Router (/api)"]
        AuthMiddleware["Security & Auth (JWT + bcrypt)"]
        
        subgraph Endpoints["Domain Controllers"]
            AuthEP["/auth"]
            PracticeEP["/practice"]
            QuestionEP["/questions"]
            NotesEP["/notes"]
            ProgressEP["/progress"]
            SystemEP["/system"]
        end

        AIService["AI Service Layer (Prompt Engineering & Pydantic Validator)"]
        
        Router --> AuthMiddleware
        AuthMiddleware --> Endpoints
        PracticeEP --> AIService
        QuestionEP --> AIService
        NotesEP --> AIService
        ProgressEP --> AIService
    end

    subgraph DataLayer["Persistence Layer"]
        ORM["SQLAlchemy ORM (2.0)"]
        DB[("SQLite Database / PostgreSQL Ready")]
        Endpoints --> ORM
        ORM --> DB
    end

    subgraph LocalAI["Local AI Inference Engine"]
        OllamaDaemon["Ollama Local Daemon (Port 11434)"]
        LLMWeights["Local Model Weights (gemma3 / qwen3:4b / qwen3:8b)"]
        AIService -->|"HTTP JSON Stream / REST"| OllamaDaemon
        OllamaDaemon --> LLMWeights
    end

    APIClient -->|"HTTP / REST API (Port 8000)"| Router
```

---

## 2. Layered Component Breakdown

### A. Presentation Layer (Frontend)
- **Framework**: React 18, TypeScript, Vite.
- **Styling & Tokens**: Tailwind CSS with dark and light themes, Linear-inspired cards, glassmorphic headers, and responsive drawers.
- **State Management**:
  - `AuthContext`: Manages JWT tokens, user profiles, login/registration lifecycle, and protected routing.
  - `ThemeContext`: Handles dark/light theme switching with `localStorage` persistence and DOM class synchronization.
- **Service Layer (`src/services/api.ts`)**: Centralized Axios client configured with automatic request token attachment and 401 expiration handling.

### B. Business & Application Layer (Backend)
- **Framework**: FastAPI (Asynchronous Python 3.13).
- **Security & Authorization**:
  - `bcrypt` hashing for password storage.
  - Signed HS256 JWT tokens for stateless authentication.
  - Dependency Injection (`deps.py` -> `get_current_user`, `get_db`) ensuring strict tenant data isolation.
- **CORS Middleware**: Pre-configured for Vite development ports (`5173`, `3000`) and production deployment.

### C. Dedicated AI Service Layer (`backend/app/services/ai_service.py`)
- Completely decoupled from HTTP route handlers.
- **7 Encapsulated AI Workflows**:
  1. `generate_interview_questions()`: Parametric question generation constrained to valid JSON output.
  2. `evaluate_interview_answer()`: Multi-dimensional rubric evaluation (Technical Accuracy, Relevance, Completeness, Clarity, Missing Concepts, Mistakes, Model Answer).
  3. `generate_study_notes()`: Synthesizes structured markdown study materials.
  4. `process_note_action()`: Executes note-level actions (*Summarize*, *Explain*, *Bullet Points*, *Generate 5 Qs*, *Revision Cheat Sheet*).
  5. `generate_progress_recommendations()`: Converts empirical weak-topic evaluation scores into strategic action plans.
  6. `check_health()`: Diagnostic probing of Ollama endpoint connectivity and local models.
  7. `_call_ollama()`: Low-level HTTP executor featuring configurable timeouts, JSON extraction, and connection error handling.

### D. Persistence Layer (Database)
- **ORM**: SQLAlchemy 2.0 with declarative base models.
- **Database Engine**: SQLite (`interviewprep.db`) with `check_same_thread=False` for zero-setup local storage, configured to swap to PostgreSQL with only an environment variable change (`DATABASE_URL`).

---

## 3. Database Schema & Entity Relationships (ERD)

```mermaid
erDiagram
    USERS ||--o{ USER_PREFERENCES : has
    USERS ||--o{ QUESTIONS : owns
    USERS ||--o{ PRACTICE_SESSIONS : conducts
    USERS ||--o{ ANSWERS : submits
    USERS ||--o{ NOTES : creates
    USERS ||--o{ BOOKMARKS : saves
    
    PRACTICE_SESSIONS ||--o{ ANSWERS : contains
    QUESTIONS ||--o{ ANSWERS : evaluated_against
    QUESTIONS ||--o{ BOOKMARKS : referenced_by

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        datetime created_at
    }

    USER_PREFERENCES {
        int id PK
        int user_id FK
        string job_role
        string experience_level
        string preferred_difficulty
        string interview_type
        datetime updated_at
    }

    QUESTIONS {
        int id PK
        int user_id FK
        string job_role
        string category
        string topic
        string difficulty
        text question_text
        text key_concepts
        boolean is_completed
        datetime created_at
    }

    PRACTICE_SESSIONS {
        int id PK
        int user_id FK
        string job_role
        string interview_type
        string difficulty
        datetime started_at
        datetime completed_at
        int total_questions
        boolean is_completed
    }

    ANSWERS {
        int id PK
        int session_id FK
        int question_id FK
        int user_id FK
        text user_answer
        float overall_score
        float technical_accuracy
        float relevance
        float completeness
        float clarity
        text feedback
        text missing_concepts
        text mistakes
        text suggestions
        text improved_answer
        datetime created_at
    }

    NOTES {
        int id PK
        int user_id FK
        string title
        text content
        string category
        string tags
        boolean is_pinned
        boolean is_favorite
        datetime created_at
        datetime updated_at
    }

    BOOKMARKS {
        int id PK
        int user_id FK
        int question_id FK
        datetime created_at
    }
```

---

## 4. End-to-End Workflow: Interactive Practice Session

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant UI as React Frontend
    participant API as FastAPI Backend
    participant DB as SQLite Database
    participant AI as Ollama Service

    User->>UI: Selects Role & Difficulty, clicks "Start Practice"
    UI->>API: POST /api/practice/start
    API->>DB: Create PracticeSession record
    API->>DB: Query or generate questions matching criteria
    alt Questions needed
        API->>AI: generate_interview_questions()
        AI-->>API: JSON List of Questions
        API->>DB: Save Questions
    end
    API-->>UI: Return PracticeSession + Question Pool

    loop For each Question in Session
        UI->>User: Display question & answer text editor
        User->>UI: Types answer, clicks "Submit for Evaluation"
        UI->>API: POST /api/practice/answer (user_answer, question_id)
        API->>AI: evaluate_interview_answer(question_text, user_answer)
        AI-->>API: Rubric Scores (/10), Gaps, Model Answer
        API->>DB: Insert Answer record & mark question completed
        API-->>UI: Return Answer Evaluation
        UI->>User: Renders Score Gauge, Feedback & Exemplary Answer
        User->>UI: Clicks "Next Question"
    end

    User->>UI: Complete Session
    UI->>API: POST /api/practice/{id}/complete
    API->>DB: Update PracticeSession (is_completed=True)
    API-->>UI: Return Session Summary
    UI->>User: Displays Completion Badge & Average Session Score
```

---

## 5. Security & Isolation Model

1. **Local Privacy**: Model inference happens entirely on local hardware (`127.0.0.1:11434`). Candidate answers, interview transcriptions, and proprietary code solutions are never transmitted to external cloud servers.
2. **User Data Isolation**: Every database query for questions, notes, practice sessions, bookmarks, and analytics is filtered strictly by the authenticated `current_user.id` extracted from the cryptographically verified JWT bearer token.
3. **Password Security**: Passwords are salted and hashed using standard `bcrypt` before persistence.
4. **Resilience & Graceful Degradation**:
   - Timeouts are handled via `httpx.TimeoutException` without server panics.
   - Database sessions use dependency cleanup (`yield db / db.close()`).
   - If Ollama is temporarily offline or loading, clean HTTP 503 notifications guide the user rather than leaking internal traces.
