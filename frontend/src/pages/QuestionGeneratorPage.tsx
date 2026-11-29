import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { questionApi } from '../services/api';
import { GeneratedQuestionItem, DifficultyLevel } from '../types';
import { Badge } from '../components/ui/Badge';
import {
  Sparkles,
  RefreshCw,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Loader2,
  Plus,
  BookOpen
} from 'lucide-react';

interface QuestionGeneratorPageProps {
  onNavigate: (page: string) => void;
}

const CATEGORIES = [
  'Technical fundamentals',
  'Programming',
  'Data structures and algorithms',
  'Database management',
  'Operating systems',
  'Computer networks',
  'System design',
  'Behavioral questions',
  'HR questions',
  'Scenario-based questions',
];

export const QuestionGeneratorPage: React.FC<QuestionGeneratorPageProps> = ({ onNavigate }) => {
  const { preference } = useAuth();

  const [role, setRole] = useState(preference?.job_role || 'Full Stack Developer');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(preference?.preferred_difficulty || 'Medium');
  const [count, setCount] = useState<number>(3);
  const [specificTopic, setSpecificTopic] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedList, setGeneratedList] = useState<GeneratedQuestionItem[]>([]);
  const [savedIndexSet, setSavedIndexSet] = useState<Set<number>>(new Set());
  const [expandedConcepts, setExpandedConcepts] = useState<Set<number>>(new Set());

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSavedIndexSet(new Set());
    setExpandedConcepts(new Set());

    try {
      const res = await questionApi.generate({
        job_role: role,
        category: category,
        difficulty: difficulty,
        count: count,
        specific_topic: specificTopic.trim() || undefined,
      });
      setGeneratedList(res.data.questions);
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.detail || 'Failed to generate questions. Ensure Ollama is running.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToBank = async (q: GeneratedQuestionItem, index: number) => {
    try {
      await questionApi.save({
        job_role: role,
        category: q.category,
        topic: q.topic,
        difficulty: q.difficulty as DifficultyLevel,
        question_text: q.question_text,
        key_concepts: q.key_concepts?.join(', '),
      });
      setSavedIndexSet(prev => new Set(prev).add(index));
    } catch (err: any) {
      console.error(err);
      alert('Could not save question to bank.');
    }
  };

  const toggleConcepts = (index: number) => {
    setExpandedConcepts(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
          <Sparkles className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
          AI Interview Question Generator
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Synthesize high-yield, realistic interview questions powered by local Ollama AI.
        </p>
      </div>

      {/* Generator Configuration Card */}
      <form onSubmit={handleGenerate} className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Target Role */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
              Job Role
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
              Interview Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
              Difficulty Tier
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          {/* Question Count */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
              Question Count
            </label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value={1}>1 Question</option>
              <option value={3}>3 Questions</option>
              <option value={5}>5 Questions</option>
            </select>
          </div>
        </div>

        {/* Specific Topic */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
            Focus Topic (Optional)
          </label>
          <input
            type="text"
            value={specificTopic}
            onChange={(e) => setSpecificTopic(e.target.value)}
            placeholder="e.g. Garbage Collection, B-Trees, Microfrontends, CAP Theorem..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs text-slate-400 font-medium">
            AI inferences utilize your configured local Ollama instance.
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating with AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Questions</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">AI Generation Failed</p>
            <p className="text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* Results List */}
      {generatedList.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Generated Questions ({generatedList.length})
            </h2>
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Regenerate Set</span>
            </button>
          </div>

          <div className="space-y-4">
            {generatedList.map((q, idx) => {
              const isSaved = savedIndexSet.has(idx);
              const showConcepts = expandedConcepts.has(idx);

              return (
                <div
                  key={idx}
                  className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4 transition hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{q.category}</Badge>
                      <Badge variant="purple">{q.topic}</Badge>
                      <Badge
                        variant={q.difficulty === 'Easy' ? 'success' : q.difficulty === 'Medium' ? 'warning' : 'error'}
                      >
                        {q.difficulty}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSaveToBank(q, idx)}
                        disabled={isSaved}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                          isSaved
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Saved to Bank</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>Save Question</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
                    {q.question_text}
                  </p>

                  {/* Expected Key Concepts dropdown */}
                  {q.key_concepts && q.key_concepts.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => toggleConcepts(idx)}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline"
                      >
                        <span>{showConcepts ? 'Hide Expected Key Concepts' : 'Show Expected Key Concepts'}</span>
                        {showConcepts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {showConcepts && (
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex flex-wrap gap-1.5 animate-fade-in">
                          {q.key_concepts.map((concept, cIdx) => (
                            <span
                              key={cIdx}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                            >
                              {concept}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
