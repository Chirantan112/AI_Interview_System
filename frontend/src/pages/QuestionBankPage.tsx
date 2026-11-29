import React, { useState, useEffect } from 'react';
import { questionApi, bookmarkApi } from '../services/api';
import { Question } from '../types';
import { Badge } from '../components/ui/Badge';
import {
  BookOpen,
  Search,
  Bookmark,
  CheckCircle2,
  Trash2,
  PlaySquare,
  Filter,
  Plus,
  Loader2,
  Sparkles
} from 'lucide-react';

interface QuestionBankPageProps {
  onNavigate: (page: string) => void;
}

export const QuestionBankPage: React.FC<QuestionBankPageProps> = ({ onNavigate }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [diffFilter, setDiffFilter] = useState('');
  const [completedFilter, setCompletedFilter] = useState<string>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  useEffect(() => {
    loadQuestions();
  }, [roleFilter, diffFilter, completedFilter, bookmarkedOnly]);

  const loadQuestions = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (roleFilter) params.role = roleFilter;
      if (diffFilter) params.difficulty = diffFilter;
      if (completedFilter === 'completed') params.completed = true;
      if (completedFilter === 'uncompleted') params.completed = false;
      if (bookmarkedOnly) params.bookmarked_only = true;
      if (search.trim()) params.search = search.trim();

      const res = await questionApi.getAll(params);
      setQuestions(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadQuestions();
  };

  const toggleBookmark = async (q: Question, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (q.is_bookmarked) {
        await bookmarkApi.remove(q.id);
      } else {
        await bookmarkApi.add(q.id);
      }
      setQuestions(prev =>
        prev.map(item => item.id === q.id ? { ...item, is_bookmarked: !item.is_bookmarked } : item)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const toggleComplete = async (q: Question, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await questionApi.toggleComplete(q.id);
      setQuestions(prev =>
        prev.map(item => item.id === q.id ? { ...item, is_completed: res.data.is_completed } : item)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      await questionApi.delete(id);
      setQuestions(prev => prev.filter(q => q.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Interview Question Bank
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse, filter, bookmark, and practice saved interview questions.
          </p>
        </div>

        <button
          onClick={() => onNavigate('generator')}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate More Questions</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by keywords, concepts, or topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          {/* Difficulty filter */}
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          {/* Status filter */}
          <select
            value={completedFilter}
            onChange={(e) => setCompletedFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="all">All Completion Status</option>
            <option value="completed">Completed Only</option>
            <option value="uncompleted">Uncompleted Only</option>
          </select>

          {/* Bookmarked toggle */}
          <button
            onClick={() => setBookmarkedOnly(!bookmarkedOnly)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${
              bookmarkedOnly
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-indigo-600' : ''}`} />
            <span>Bookmarked Only</span>
          </button>
        </div>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          <span>Loading questions...</span>
        </div>
      ) : questions.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <BookOpen className="w-10 h-10 stroke-[1.2] text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No questions found</h3>
          <p className="text-xs text-slate-400">Try adjusting your filters or use the AI Generator to add questions.</p>
          <button
            onClick={() => onNavigate('generator')}
            className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Generate Questions
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <div
              key={q.id}
              className={`p-6 rounded-3xl border transition-all ${
                q.is_completed
                  ? 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 opacity-90'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{q.job_role}</Badge>
                  <Badge variant="neutral">{q.category}</Badge>
                  <Badge variant="purple">{q.topic}</Badge>
                  <Badge variant={q.difficulty === 'Easy' ? 'success' : q.difficulty === 'Medium' ? 'warning' : 'error'}>
                    {q.difficulty}
                  </Badge>
                  {q.is_completed && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 ml-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => toggleBookmark(q, e)}
                    title="Bookmark Question"
                    className={`p-2 rounded-xl border text-xs transition ${
                      q.is_bookmarked
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${q.is_bookmarked ? 'fill-indigo-600' : ''}`} />
                  </button>

                  <button
                    onClick={(e) => toggleComplete(q, e)}
                    title={q.is_completed ? 'Mark Incomplete' : 'Mark Completed'}
                    className={`p-2 rounded-xl border text-xs transition ${
                      q.is_completed
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={(e) => handleDelete(q.id, e)}
                    title="Delete Question"
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed mb-4">
                {q.question_text}
              </p>

              {q.key_concepts && (
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-4 flex items-baseline gap-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Key Concepts:</span>
                  <span>{q.key_concepts}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Added on {new Date(q.created_at).toLocaleDateString()}
                </span>

                <button
                  onClick={() => onNavigate('practice')}
                  className="px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <PlaySquare className="w-3.5 h-3.5" />
                  <span>Practice In Mock Session</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
