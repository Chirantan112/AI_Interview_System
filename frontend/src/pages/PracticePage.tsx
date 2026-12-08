import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { practiceApi, questionApi } from '../services/api';
import { Question, Answer, PracticeSession, DifficultyLevel, InterviewType } from '../types';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Badge } from '../components/ui/Badge';
import {
  PlaySquare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ChevronRight,
  ArrowRight,
  Send,
  Loader2,
  Check,
  Award,
  Lightbulb,
  XCircle,
  HelpCircle,
  BookOpen
} from 'lucide-react';

interface PracticePageProps {
  onNavigate: (page: string) => void;
}

export const PracticePage: React.FC<PracticePageProps> = ({ onNavigate }) => {
  const { preference } = useAuth();

  // Setup state
  const [inSession, setInSession] = useState(false);
  const [role, setRole] = useState(preference?.job_role || 'Full Stack Developer');
  const [type, setType] = useState<InterviewType>(preference?.interview_type || 'Technical');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(preference?.preferred_difficulty || 'Medium');
  const [questionCount, setQuestionCount] = useState<number>(3);
  const [topic, setTopic] = useState('');

  // Active session data
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Answering & Evaluation state
  const [userAnswer, setUserAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState<Answer | null>(null);
  const [historyAnswers, setHistoryAnswers] = useState<Answer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sessionFinished, setSessionFinished] = useState(false);

  const startSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEvaluating(true);

    try {
      const res = await practiceApi.startSession({
        job_role: role,
        interview_type: type,
        difficulty: difficulty,
        topic: topic.trim() || undefined,
        question_count: questionCount,
      });
      setSession(res.data);

      // Fetch questions available for practice
      const qRes = await questionApi.getAll({
        role: role,
        difficulty: difficulty,
      });

      // Filter or slice up to questionCount
      let sessionQs = qRes.data;
      if (sessionQs.length === 0) {
        // Fallback fetch all
        const allRes = await questionApi.getAll();
        sessionQs = allRes.data;
      }

      setQuestions(sessionQs.slice(0, questionCount));
      setCurrentIndex(0);
      setUserAnswer('');
      setCurrentAnswer(null);
      setHistoryAnswers([]);
      setSessionFinished(false);
      setInSession(true);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to initialize practice session. Ensure Ollama is running.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim()) {
      setError('Please write an answer before submitting for AI evaluation.');
      return;
    }
    const currentQ = questions[currentIndex];
    if (!currentQ) return;

    setEvaluating(true);
    setError(null);

    try {
      const res = await practiceApi.submitAnswer({
        session_id: session?.id,
        question_id: currentQ.id,
        user_answer: userAnswer,
      });

      setCurrentAnswer(res.data);
      setHistoryAnswers(prev => [...prev, res.data]);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Answer evaluation failed. Please check AI connection.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(prev => prev + 1);
      setUserAnswer('');
      setCurrentAnswer(null);
    } else {
      handleCompleteSession();
    }
  };

  const handleRetryQuestion = () => {
    setUserAnswer('');
    setCurrentAnswer(null);
  };

  const handleCompleteSession = async () => {
    if (session) {
      try {
        await practiceApi.completeSession(session.id);
      } catch (e) {
        console.error(e);
      }
    }
    setSessionFinished(true);
  };

  // Safe JSON parse helpers for evaluation badges
  const parseList = (str?: string): string[] => {
    if (!str) return [];
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : [String(parsed)];
    } catch {
      return str.split(',').map(s => s.trim()).filter(Boolean);
    }
  };

  // Render Setup Screen if not in session
  if (!inSession) {
    return (
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in pb-12">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <PlaySquare className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Interactive Interview Practice
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Simulate realistic live interview questions one at a time and receive rigorous AI grading.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={startSession} className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Target Job Role
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Interview Round
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as InterviewType)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Technical">Technical Round</option>
                  <option value="HR">HR Round</option>
                  <option value="Behavioral">Behavioral Round</option>
                  <option value="Mixed">Mixed Round</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Number of Questions
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value={3}>3 Questions (Quick Sprint)</option>
                  <option value={5}>5 Questions (Standard)</option>
                  <option value={8}>8 Questions (Deep Mock)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Specific Topic Focus (Optional)
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Concurrency, SQL joins, React hooks, System Scaling..."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">
              Real-time rubric grading across 5 metrics.
            </span>
            <button
              type="submit"
              disabled={evaluating}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/25 transition flex items-center gap-2"
            >
              {evaluating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Preparing Session...</span>
                </>
              ) : (
                <>
                  <span>Start Practice Session</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Session Completed Summary Screen
  if (sessionFinished) {
    const totalScore = historyAnswers.reduce((acc, a) => acc + a.overall_score, 0);
    const avgScore = historyAnswers.length > 0 ? (totalScore / historyAnswers.length).toFixed(1) : '0.0';

    return (
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in py-8">
        <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-md shadow-emerald-500/10">
            <Award className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Practice Session Completed!
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              You practiced {historyAnswers.length} questions for {role}.
            </p>
          </div>

          <div className="flex items-center justify-center">
            <ScoreGauge score={Number(avgScore)} size="lg" label="Session Average Score" />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 max-w-md mx-auto text-xs text-slate-600 dark:text-slate-400">
            All answers, rubric evaluations, and recommendations have been saved to your progress history.
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => {
                setInSession(false);
                setSessionFinished(false);
              }}
              className="px-6 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Start Another Session
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md"
            >
              View in Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Top Session Status Bar */}
      <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Role: <strong className="text-slate-700 dark:text-slate-300">{role}</strong>
          </span>
        </div>

        <button
          onClick={handleCompleteSession}
          className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition"
        >
          End Session Early
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Question Card */}
      {currentQ ? (
        <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="primary">{currentQ.category}</Badge>
              <Badge variant="purple">{currentQ.topic}</Badge>
              <Badge variant={currentQ.difficulty === 'Easy' ? 'success' : currentQ.difficulty === 'Medium' ? 'warning' : 'error'}>
                {currentQ.difficulty}
              </Badge>
            </div>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
            {currentQ.question_text}
          </h2>
        </div>
      ) : (
        <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
          <p className="text-sm text-slate-500">No questions were found for this session criteria.</p>
          <button
            onClick={() => setInSession(false)}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Back to Setup
          </button>
        </div>
      )}

      {/* Answer Editor or AI Feedback */}
      {!currentAnswer ? (
        <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Your Answer
            </label>
            <span className="text-xs text-slate-400">
              {userAnswer.split(/\s+/).filter(Boolean).length} words
            </span>
          </div>

          <textarea
            rows={8}
            value={userAnswer}
            onChange={(e) => {
              setUserAnswer(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !evaluating && userAnswer.trim()) {
                e.preventDefault();
                handleSubmitAnswer();
              }
            }}
            disabled={evaluating}
            placeholder="Structure your answer clearly. Include core concepts, real-world examples, tradeoffs, or the STAR format for behavioral questions... (Ctrl+Enter to submit)"
            className="w-full p-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition leading-relaxed font-mono"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-400">
              Take your time to articulate a thoughtful, structured response.
            </span>
            <button
              onClick={handleSubmitAnswer}
              disabled={evaluating || !userAnswer.trim()}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition flex items-center gap-2 disabled:opacity-50"
            >
              {evaluating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Evaluating with AI...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit for Evaluation</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Detailed AI Evaluation Results */
        <div className="space-y-6 animate-fade-in">
          {/* Score Header Card */}
          <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-6">
                <ScoreGauge score={currentAnswer.overall_score} size="md" label="Overall Score" />
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    AI Evaluation Summary
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
                    {currentAnswer.feedback}
                  </p>
                </div>
              </div>

              {/* Sub-scores */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full sm:w-auto">
                {[
                  { label: 'Accuracy', val: currentAnswer.technical_accuracy },
                  { label: 'Relevance', val: currentAnswer.relevance },
                  { label: 'Complete', val: currentAnswer.completeness },
                  { label: 'Clarity', val: currentAnswer.clarity },
                ].map((s, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">{s.label}</span>
                    <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{s.val.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Missing Concepts & Mistakes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                  <HelpCircle className="w-4 h-4 text-amber-600" />
                  Missing Concepts / Keywords
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {parseList(currentAnswer.missing_concepts).map((concept, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-xs text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                      {concept}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  Mistakes or Misconceptions
                </div>
                <ul className="text-xs text-rose-900 dark:text-rose-200 space-y-1 list-disc list-inside">
                  {parseList(currentAnswer.mistakes).map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Suggestions */}
            {parseList(currentAnswer.suggestions).length > 0 && (
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/60 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider">
                  <Lightbulb className="w-4 h-4 text-indigo-600" />
                  Actionable Suggestions for Improvement
                </div>
                <ul className="text-xs text-indigo-950 dark:text-indigo-200 space-y-1 list-disc list-inside">
                  {parseList(currentAnswer.suggestions).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Improved Sample Answer */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                Exemplary Model Answer (AI Benchmarked)
              </span>
              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed font-mono">
                {currentAnswer.improved_answer}
              </p>
            </div>

            {/* User's Original Answer */}
            <div className="p-4 rounded-2xl bg-slate-100/60 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300 block">Your Submitted Answer:</span>
              <p className="italic">{currentAnswer.user_answer}</p>
            </div>

            {/* Actions: Retry vs Next */}
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={handleRetryQuestion}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Answer</span>
              </button>

              <button
                onClick={handleNextQuestion}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md flex items-center gap-2"
              >
                <span>{currentIndex + 1 < questions.length ? 'Next Question' : 'Complete Session'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
