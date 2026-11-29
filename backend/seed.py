import os
import sys

# Ensure backend root is on python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.preference import UserPreference
from app.models.question import Question
from app.models.note import Note
from app.core.security import get_password_hash

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if demo user already exists
        existing_user = db.query(User).filter(User.email == "demo@interviewprep.ai").first()
        if not existing_user:
            demo_user = User(
                name="Alex Developer",
                email="demo@interviewprep.ai",
                password_hash=get_password_hash("password123")
            )
            db.add(demo_user)
            db.flush()

            pref = UserPreference(
                user_id=demo_user.id,
                job_role="Full Stack Developer",
                experience_level="Intermediate",
                preferred_difficulty="Medium",
                interview_type="Mixed"
            )
            db.add(pref)

            # Seed foundational question bank
            seed_questions = [
                {
                    "job_role": "Full Stack Developer",
                    "category": "Technical fundamentals",
                    "topic": "Event Loop & Asynchronous I/O",
                    "difficulty": "Medium",
                    "question_text": "Explain how the JavaScript Event Loop coordinates the Call Stack, Microtask Queue (Promises), and Macrotask Queue (setTimeout). What is the output order and why?",
                    "key_concepts": "Call Stack, Microtask queue priority, Web APIs, Macrotasks, Event loop tick"
                },
                {
                    "job_role": "Full Stack Developer",
                    "category": "System design",
                    "topic": "REST vs GraphQL & Caching",
                    "difficulty": "Medium",
                    "question_text": "Compare REST and GraphQL architectures for high-traffic web applications. When would you choose GraphQL over REST, and how does each handle caching and over-fetching?",
                    "key_concepts": "Over-fetching, Under-fetching, HTTP caching (ETags, CDN), N+1 query problem, Schema definition"
                },
                {
                    "job_role": "Full Stack Developer",
                    "category": "Database management",
                    "topic": "Database Indexing & Query Optimization",
                    "difficulty": "Hard",
                    "question_text": "How do B-Tree and Hash indexes work internally in relational databases? What are covering indexes and when can adding an index degrade database performance?",
                    "key_concepts": "B-Tree balance, Disk I/O, Write amplification, Composite indexes, EXPLAIN plan"
                },
                {
                    "job_role": "Frontend Developer",
                    "category": "Programming",
                    "topic": "React Rendering & Reconciliation",
                    "difficulty": "Medium",
                    "question_text": "Describe React's Reconciliation process and the Fiber architecture. How does React determine when to re-render a component, and how do useMemo and useCallback optimize this?",
                    "key_concepts": "Virtual DOM diffing, Fiber tree, Memoization, Referential equality, Key prop heuristics"
                },
                {
                    "job_role": "Backend Developer",
                    "category": "Computer networks",
                    "topic": "TCP vs UDP & HTTP/2 vs HTTP/3",
                    "difficulty": "Medium",
                    "question_text": "Explain the TCP 3-way handshake and why HTTP/3 migrated to QUIC over UDP instead of TCP. How does HTTP/3 resolve Head-of-Line (HoL) blocking?",
                    "key_concepts": "TCP SYN-ACK, Packet loss, Head-of-Line blocking, QUIC multiplexing, TLS 1.3 handshake"
                },
                {
                    "job_role": "Python Developer",
                    "category": "Programming",
                    "topic": "GIL & Concurrency Patterns",
                    "difficulty": "Hard",
                    "question_text": "What is Python's Global Interpreter Lock (GIL)? Compare how threading, multiprocessing, and asyncio achieve concurrency in Python. When would you pick each?",
                    "key_concepts": "GIL, CPython memory management, CPU-bound vs I/O-bound, Thread context switching, Asyncio event loop"
                },
                {
                    "job_role": "HR Interview Preparation",
                    "category": "Behavioral questions",
                    "topic": "Conflict Resolution (STAR Method)",
                    "difficulty": "Medium",
                    "question_text": "Tell me about a time you had a strong technical disagreement with a senior engineer or product manager about architecture or deadlines. How did you resolve it?",
                    "key_concepts": "STAR technique, Objective data, Empathy, Compromise, Business impact"
                },
                {
                    "job_role": "HR Interview Preparation",
                    "category": "HR questions",
                    "topic": "Handling Project Failure & Accountability",
                    "difficulty": "Easy",
                    "question_text": "Describe a project where things went significantly wrong or missed a major deliverable. What was your role, how did you respond, and what did you learn?",
                    "key_concepts": "Accountability, Root Cause Analysis, Post-mortem culture, Resilience"
                }
            ]

            for q in seed_questions:
                db_q = Question(
                    user_id=demo_user.id,
                    job_role=q["job_role"],
                    category=q["category"],
                    topic=q["topic"],
                    difficulty=q["difficulty"],
                    question_text=q["question_text"],
                    key_concepts=q["key_concepts"],
                    is_completed=False
                )
                db.add(db_q)

            # Seed sample study notes
            seed_notes = [
                {
                    "title": "System Design: Microservices Resilience & Circuit Breakers",
                    "category": "System Design",
                    "tags": "Architecture, Resilience, Distributed Systems",
                    "is_pinned": True,
                    "is_favorite": True,
                    "content": """## Microservices Resilience Patterns

### 1. Circuit Breaker Pattern
- **Closed**: Requests flow normally. If failure rate exceeds threshold (e.g. 50% over 10s), breaker trips to Open.
- **Open**: Requests fail fast immediately without calling downstream service. Fallback logic is executed.
- **Half-Open**: After cooldown timer (e.g. 30s), a trial probe request is allowed. If successful, resets to Closed.

### 2. Rate Limiting Algorithms
- **Token Bucket**: Bursts allowed up to bucket capacity.
- **Leaky Bucket**: Smooths out traffic to a constant rate.
- **Sliding Window Log**: Highly accurate, prevents boundary double-spend.

### Interview Key Takeaways:
- Always define fallbacks and timeouts when calling external systems.
- Decouple asynchronous tasks with message brokers (Kafka / RabbitMQ)."""
                },
                {
                    "title": "Database Indexing Quick Sheet",
                    "category": "DBMS",
                    "tags": "SQL, PostgreSQL, Performance",
                    "is_pinned": False,
                    "is_favorite": True,
                    "content": """## Database Indexing Cheat Sheet

### When to Index:
- Columns frequently used in `WHERE`, `JOIN`, `ORDER BY`, `GROUP BY`.
- High cardinality columns (many unique values).

### Avoid Indexing:
- Very small tables (full scan is faster).
- Low cardinality columns (e.g. boolean flags, gender).
- Write-heavy tables where read latency is not critical (every index incurs write penalty).

### Composite Index Rule of Thumb:
- Place exact-match equality columns first, followed by range condition columns."""
                }
            ]

            for n in seed_notes:
                db_note = Note(
                    user_id=demo_user.id,
                    title=n["title"],
                    category=n["category"],
                    tags=n["tags"],
                    is_pinned=n["is_pinned"],
                    is_favorite=n["is_favorite"],
                    content=n["content"]
                )
                db.add(db_note)

            db.commit()
            print("Database seeded with demo user (demo@interviewprep.ai / password123) and sample questions/notes!")
        else:
            print("Database already contains demo user.")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
