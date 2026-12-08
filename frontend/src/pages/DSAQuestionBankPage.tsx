import React, { useState, useEffect } from 'react';
import { dsaApi } from '../services/api';
import {
  DSACompany,
  DSAQuestion,
  DSAHintResponse,
  DSAAnalyzeResponse,
} from '../types';
import {
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Filter,
  Lightbulb,
  Search,
  Sparkles,
  Star,
  Tag,
  X,
  Code,
  BookOpen,
  ChevronRight,
  TrendingUp,
  Cpu,
  Layers,
  Check,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  PlusCircle,
  ArrowUpDown,
} from 'lucide-react';


const SUPPORTED_LANGUAGES = [
  'Python',
  'C++',
  'Java',
  'JavaScript',
  'TypeScript',
  'C',
  'C#',
  'Go',
  'Rust',
  'Kotlin',
] as const;

type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const getStarterCode = (title: string, language: SupportedLanguage): string => {
  const comment = `// Practice your solution for: ${title}`;
  const templates: Record<SupportedLanguage, string> = {
    Python: `# Practice your solution for: ${title}\n\ndef solution():\n    pass\n`,
    'C++': `// Practice your solution for: ${title}\n#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    // Add your function here\n};\n`,
    Java: `// Practice your solution for: ${title}\nclass Solution {\n    // Add your method here\n}\n`,
    JavaScript: `${comment}\n\nfunction solution() {\n  // Write your code here\n}\n`,
    TypeScript: `${comment}\n\nfunction solution(): void {\n  // Write your code here\n}\n`,
    C: `// Practice your solution for: ${title}\n#include <stdio.h>\n\nint main(void) {\n    // Write your code here\n    return 0;\n}\n`,
    'C#': `// Practice your solution for: ${title}\nusing System;\n\npublic class Solution {\n    // Add your method here\n}\n`,
    Go: `// Practice your solution for: ${title}\npackage main\n\nfunc solution() {\n    // Write your code here\n}\n`,
    Rust: `// Practice your solution for: ${title}\nfn solution() {\n    // Write your code here\n}\n\nfn main() {\n    solution();\n}\n`,
    Kotlin: `// Practice your solution for: ${title}\nclass Solution {\n    // Add your function here\n}\n`,
  };
  return templates[language];
};

interface Props {
  onNavigate?: (page: string) => void;
}

export const DSAQuestionBankPage: React.FC<Props> = ({ onNavigate }) => {
  // Data states
  const [companies, setCompanies] = useState<DSACompany[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [questions, setQuestions] = useState<DSAQuestion[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('frequency');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Active question modal/drawer state
  const [activeQuestion, setActiveQuestion] = useState<DSAQuestion | null>(null);
  const [drawerTab, setDrawerTab] = useState<'problem' | 'hints' | 'solution' | 'mycode'>('problem');
  const [userNotes, setUserNotes] = useState<string>('');
  const [userCode, setUserCode] = useState<string>('');
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>('Python');
  const [notesSaving, setNotesSaving] = useState<boolean>(false);
  const [notesSavedSuccess, setNotesSavedSuccess] = useState<boolean>(false);

  // Hint states
  const [hints, setHints] = useState<{ [level: number]: DSAHintResponse }>({});
  const [loadingHint, setLoadingHint] = useState<number | null>(null);
  const [candidateThoughts, setCandidateThoughts] = useState<string>('');

  // AI Code Analysis states
  const [analyzingCode, setAnalyzingCode] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<DSAAnalyzeResponse | null>(null);

  // AI Question Generation Modal
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState<boolean>(false);
  const [genCompany, setGenCompany] = useState<string>('Amazon');
  const [genTopic, setGenTopic] = useState<string>('Arrays');
  const [genDifficulty, setGenDifficulty] = useState<string>('Medium');
  const [genExperience, setGenExperience] = useState<string>('Mid-level');
  const [genFocus, setGenFocus] = useState<string>('');
  const [generatingQuestion, setGeneratingQuestion] = useState<boolean>(false);

  // Initial Load: Companies & Topics
  useEffect(() => {
    loadInitialMetadata();
  }, []);

  // Fetch Questions when filters change
  useEffect(() => {
    loadQuestions();
  }, [
    selectedCompanyId,
    selectedTopic,
    selectedDifficulty,
    selectedStatus,
    bookmarkedOnly,
    sortBy,
    page,
  ]);

  const loadInitialMetadata = async () => {
    try {
      const [compRes, topRes] = await Promise.all([
        dsaApi.getCompanies(),
        dsaApi.getTopics(),
      ]);
      setCompanies(compRes.data);
      setTopics(topRes.data);
    } catch (err: any) {
      console.error('Failed to load companies or topics:', err);
    }
  };

  const loadQuestions = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dsaApi.getQuestions({
        company_id: selectedCompanyId || undefined,
        topic: selectedTopic !== 'all' ? selectedTopic : undefined,
        difficulty: selectedDifficulty !== 'all' ? selectedDifficulty : undefined,
        status_filter: selectedStatus,
        bookmarked_only: bookmarkedOnly || undefined,
        search: searchQuery.trim() || undefined,
        sort_by: sortBy,
        page: page,
        page_size: 20,
      });

      setQuestions(res.data.questions);
      setTotalPages(res.data.total_pages);
      setStats(res.data.stats);
    } catch (err: any) {
      console.error('Failed to load questions:', err);
      setError('Failed to load questions. Please check your network or try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadQuestions();
  };

  // Toggle Bookmark
  const handleToggleBookmark = async (e: React.MouseEvent, qId: number) => {
    e.stopPropagation();
    try {
      const res = await dsaApi.toggleBookmark(qId);
      setQuestions((prev) =>
        prev.map((q) => (q.id === qId ? { ...q, is_bookmarked: res.data.bookmarked } : q))
      );
      if (activeQuestion && activeQuestion.id === qId) {
        setActiveQuestion((prev) => (prev ? { ...prev, is_bookmarked: res.data.bookmarked } : null));
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  // Toggle Solved Status
  const handleToggleSolved = async (e: React.MouseEvent, q: DSAQuestion) => {
    e.stopPropagation();
    const newStatus = q.status === 'solved' ? 'unsolved' : 'solved';
    try {
      await dsaApi.updateProgress(q.id, { status: newStatus });
      setQuestions((prev) =>
        prev.map((item) => (item.id === q.id ? { ...item, status: newStatus } : item))
      );
      if (activeQuestion && activeQuestion.id === q.id) {
        setActiveQuestion((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      // Reload stats & company counts
      const compRes = await dsaApi.getCompanies();
      setCompanies(compRes.data);
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  };

  // Open Drawer / Details
  const handleOpenDetail = (q: DSAQuestion) => {
    setActiveQuestion(q);
    setDrawerTab('problem');
    setUserNotes(q.user_notes || '');
    setSelectedLanguage('Python');
    setUserCode(q.user_code || (q.solution ? getStarterCode(q.title, 'Python') : ''));
    setHints({});
    setCandidateThoughts('');
    setAnalysisResult(null);
    setNotesSavedSuccess(false);
  };

  // Save User Notes and Code
  const handleSaveNotes = async () => {
    if (!activeQuestion) return;
    try {
      setNotesSaving(true);
      await dsaApi.updateProgress(activeQuestion.id, {
        status: activeQuestion.status,
        user_notes: userNotes,
        user_code: userCode,
      });
      setNotesSavedSuccess(true);
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === activeQuestion.id
            ? { ...q, user_notes: userNotes, user_code: userCode }
            : q
        )
      );
      setTimeout(() => setNotesSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save notes:', err);
    } finally {
      setNotesSaving(false);
    }
  };

  // Request Progressive Hint
  const handleRequestHint = async (level: number) => {
    if (!activeQuestion) return;
    try {
      setLoadingHint(level);
      const res = await dsaApi.getHint({
        question_id: activeQuestion.id,
        hint_level: level,
        candidate_thoughts: candidateThoughts.trim() || undefined,
      });
      setHints((prev) => ({ ...prev, [level]: res.data }));
    } catch (err) {
      console.error('Failed to fetch hint:', err);
    } finally {
      setLoadingHint(null);
    }
  };

  // Analyze Candidate Solution
  const handleAnalyzeSolution = async () => {
    if (!activeQuestion || !userCode.trim()) return;
    try {
      setAnalyzingCode(true);
      const res = await dsaApi.analyzeSolution({
        question_id: activeQuestion.id,
        code_or_approach: userCode,
        language: selectedLanguage.toLowerCase(),
      });
      setAnalysisResult(res.data);
    } catch (err) {
      console.error('Failed to analyze solution:', err);
    } finally {
      setAnalyzingCode(false);
    }
  };

  // Generate Question with Ollama
  const handleGenerateQuestion = async () => {
    try {
      setGeneratingQuestion(true);
      const res = await dsaApi.generateQuestion({
        company_name: genCompany,
        topic: genTopic,
        difficulty: genDifficulty,
        experience_level: genExperience,
        focus_area: genFocus.trim() || undefined,
      });

      setIsGenerateModalOpen(false);
      setGenFocus('');
      // Reload companies and questions
      await loadInitialMetadata();
      await loadQuestions();
      // Open the newly generated question
      handleOpenDetail(res.data);
    } catch (err: any) {
      console.error('Failed to generate question:', err);
      alert('Failed to generate AI question. Please ensure Ollama is running.');
    } finally {
      setGeneratingQuestion(false);
    }
  };

  // Calculate overall percentage
  const totalBankQuestions = stats?.total_bank_questions || 0;
  const userSolvedCount = stats?.user_solved_count || 0;
  const overallPercentage = totalBankQuestions > 0 ? Math.round((userSolvedCount / totalBankQuestions) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-8 space-y-8">
      {/* 1. Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl">
              <Building2 className="w-7 h-7" />
            </span>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Company-Wise DSA Question Bank
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Targeted DSA interview questions curated for top tier companies. Verified datasets & local Ollama AI generation.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsGenerateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-all shadow-sm shadow-blue-500/20 active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Generate Question</span>
          </button>
        </div>
      </div>

      {/* 2. Top Analytics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Questions */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Canonical Questions
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {totalBankQuestions}
            </p>
            <p className="text-xs text-slate-500 mt-1">Spanning 25 DSA Topics</p>
          </div>
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Solved Progress */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Preparation Progress
            </p>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {overallPercentage}%
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {userSolvedCount} <span className="text-sm font-normal text-slate-500">/ {totalBankQuestions}</span>
          </p>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${overallPercentage}%` }}
            />
          </div>
        </div>

        {/* Difficulty Breakdown */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Difficulty Distribution
          </p>
          <div className="flex items-center justify-between text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Easy: {stats?.easy_count || 0}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Medium: {stats?.medium_count || 0}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Hard: {stats?.hard_count || 0}</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2">FAANG interview distribution</p>
        </div>

        {/* Companies Count */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Active Companies
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {companies.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Amazon, Google, MSFT, Accenture</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Company Selection Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Filter by Target Company</span>
            {selectedCompanyId && (
              <button
                onClick={() => {
                  setSelectedCompanyId(null);
                  setPage(1);
                }}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-normal"
              >
                (Clear selection)
              </button>
            )}
          </h2>
          <span className="text-xs text-slate-500">Click a company card to isolate questions</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {companies.map((comp) => {
            const isSelected = selectedCompanyId === comp.id;
            const compProgress = comp.total_questions > 0 ? Math.round((comp.solved_questions / comp.total_questions) * 100) : 0;
            return (
              <div
                key={comp.id}
                onClick={() => {
                  setSelectedCompanyId(isSelected ? null : comp.id);
                  setPage(1);
                }}
                className={`cursor-pointer p-5 rounded-xl border transition-all duration-200 relative overflow-hidden group ${
                  isSelected
                    ? 'border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 shadow-md ring-2 ring-blue-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white shadow-sm"
                      style={{ backgroundColor: comp.color || '#3B82F6' }}
                    >
                      {comp.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {comp.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {comp.total_questions} questions
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                {/* Mini Difficulty Badges */}
                <div className="flex items-center gap-2 text-xs mb-3">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 text-[11px] font-medium">
                    {comp.easy_count} Easy
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 text-[11px] font-medium">
                    {comp.medium_count} Med
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 text-[11px] font-medium">
                    {comp.hard_count} Hard
                  </span>
                </div>

                {/* Solved Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Solved</span>
                    <span>{comp.solved_questions} / {comp.total_questions} ({compProgress}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${compProgress}%`,
                        backgroundColor: comp.color || '#3B82F6',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Filter Toolbar & Topic Pills */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Search & Selectors */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, concepts, or keywords (e.g. 'Two Sum', 'Cycle', 'Tree')..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400"
            />
          </form>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Difficulty */}
            <select
              value={selectedDifficulty}
              onChange={(e) => {
                setSelectedDifficulty(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            {/* Status */}
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="unsolved">Unsolved</option>
              <option value="solved">Solved</option>
              <option value="attempted">Attempted</option>
            </select>

            {/* Sort by */}
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="frequency">Highest Frequency</option>
              <option value="title">Problem Title</option>
              <option value="difficulty">Difficulty</option>
              <option value="newest">Recently Added</option>
            </select>

            {/* Bookmarked Only Toggle */}
            <button
              onClick={() => {
                setBookmarkedOnly(!bookmarkedOnly);
                setPage(1);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors border ${
                bookmarkedOnly
                  ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Bookmarked</span>
            </button>
          </div>
        </div>

        {/* 25 Standard Topics Scrollable Pills */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
            <button
              onClick={() => {
                setSelectedTopic('all');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                selectedTopic === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Topics ({topics.length})
            </button>

            {topics.map((t) => {
              const isAct = selectedTopic === t;
              return (
                <button
                  key={t}
                  onClick={() => {
                    setSelectedTopic(isAct ? 'all' : t);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    isAct
                      ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Questions List */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400 space-y-3">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto text-blue-600" />
            <p className="text-sm">Loading DSA Question Bank...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-500 space-y-2">
            <AlertCircle className="w-8 h-8 mx-auto" />
            <p className="text-sm">{error}</p>
          </div>
        ) : questions.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <HelpCircle className="w-10 h-10 mx-auto text-slate-400" />
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              No Questions Found
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No questions matched your active filters. Try adjusting the company, topic, difficulty, or search query.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {questions.map((q) => {
              const isSolved = q.status === 'solved';
              const isAttempted = q.status === 'attempted';

              return (
                <div
                  key={q.id}
                  onClick={() => handleOpenDetail(q)}
                  className="p-4 md:p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-4 cursor-pointer group"
                >
                  {/* Left: Status & Title & Metadata */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    {/* Solved check toggle */}
                    <button
                      onClick={(e) => handleToggleSolved(e, q)}
                      title={isSolved ? 'Mark as Unsolved' : 'Mark as Solved'}
                      className="mt-0.5 text-slate-400 hover:text-emerald-500 transition-colors"
                    >
                      {isSolved ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-100 dark:fill-emerald-950" />
                      ) : isAttempted ? (
                        <Circle className="w-5 h-5 text-amber-500 fill-amber-100 dark:fill-amber-950" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-sm md:text-base truncate">
                          {q.title}
                        </h4>

                        {/* Difficulty badge */}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                            q.difficulty === 'Easy'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                              : q.difficulty === 'Medium'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400'
                          }`}
                        >
                          {q.difficulty}
                        </span>

                        {/* Source type badge */}
                        {q.source_type === 'ai_generated' ? (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 rounded text-[11px] font-medium border border-purple-200 dark:border-purple-800">
                            <Sparkles className="w-3 h-3 text-purple-600" />
                            <span>AI Practice</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded text-[11px] font-medium border border-blue-200 dark:border-blue-800">
                            Verified Dataset
                          </span>
                        )}
                      </div>

                      {/* Topic & Companies Associated */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-medium text-slate-700 dark:text-slate-300">
                          {q.topic}
                        </span>

                        {q.companies.map((c) => (
                          <span
                            key={c.id}
                            className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                          >
                            {c.name}
                          </span>
                        ))}

                        {q.interview_frequency > 0 && (
                          <span className="text-[11px] text-slate-400">
                            Freq: {Math.round(q.interview_frequency)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-3">
                    {/* External Link */}
                    {q.source_url && (
                      <a
                        href={q.source_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        title="Open reference problem"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                    {/* Bookmark star */}
                    <button
                      onClick={(e) => handleToggleBookmark(e, q.id)}
                      className={`p-1.5 transition-colors ${
                        q.is_bookmarked
                          ? 'text-amber-500 hover:text-amber-600'
                          : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
                      }`}
                      title={q.is_bookmarked ? 'Remove Bookmark' : 'Add Bookmark'}
                    >
                      <Star className={`w-4 h-4 ${q.is_bookmarked ? 'fill-current' : ''}`} />
                    </button>

                    {/* Solve & Hints button */}
                    <button
                      onClick={() => handleOpenDetail(q)}
                      className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
                    >
                      <span>Practice & AI Hints</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6. Question Practice & AI Drawer Modal */}
      {activeQuestion && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end transition-opacity">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col overflow-hidden border-l border-slate-200 dark:border-slate-800">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                      activeQuestion.difficulty === 'Easy'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : activeQuestion.difficulty === 'Medium'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {activeQuestion.difficulty}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Topic: <strong className="text-slate-800 dark:text-slate-200">{activeQuestion.topic}</strong>
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {activeQuestion.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => handleToggleSolved(e, activeQuestion)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    activeQuestion.status === 'solved'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{activeQuestion.status === 'solved' ? 'Solved' : 'Mark Solved'}</span>
                </button>
                <button
                  onClick={() => setActiveQuestion(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-5 text-sm font-medium bg-white dark:bg-slate-900">
              <button
                onClick={() => setDrawerTab('problem')}
                className={`py-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                  drawerTab === 'problem'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Problem Statement</span>
              </button>

              <button
                onClick={() => setDrawerTab('hints')}
                className={`py-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                  drawerTab === 'hints'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>AI Progressive Hints</span>
              </button>

              <button
                onClick={() => setDrawerTab('mycode')}
                className={`py-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                  drawerTab === 'mycode'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Code className="w-4 h-4" />
                <span>My Code & AI Review</span>
              </button>

              <button
                onClick={() => setDrawerTab('solution')}
                className={`py-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                  drawerTab === 'solution'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Cpu className="w-4 h-4" />
                <span>Optimal Approach</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* TAB 1: Problem Statement */}
              {drawerTab === 'problem' && (
                <div className="space-y-6 text-sm">
                  {/* Problem Description */}
                  <div className="prose dark:prose-invert max-w-none">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Description
                    </h4>
                    <div className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {activeQuestion.description}
                    </div>
                  </div>

                  {/* Constraints */}
                  {activeQuestion.constraints && (
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Constraints & Target Complexity
                      </h4>
                      <pre className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono">
                        {activeQuestion.constraints}
                      </pre>
                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                        <span>Expected Time: <strong>{activeQuestion.time_complexity || 'Optimal'}</strong></span>
                        <span>Expected Space: <strong>{activeQuestion.space_complexity || 'O(1)'}</strong></span>
                      </div>
                    </div>
                  )}

                  {/* Target Company Appearance */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Company Interview Appearance
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {activeQuestion.companies.map((c) => (
                        <div
                          key={c.id}
                          className="px-3 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-medium border border-blue-200 dark:border-blue-800 flex items-center gap-1.5"
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          <span>{c.name} ({Math.round(c.frequency_weight)}% frequency)</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Reference URL */}
                  {activeQuestion.source_url && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                      <a
                        href={activeQuestion.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Solve on LeetCode Reference</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: AI Progressive Hints */}
              {drawerTab === 'hints' && (
                <div className="space-y-6">
                  <div className="bg-blue-50/60 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-300">
                    <p className="font-semibold mb-1">Interactive 3-Tier Progressive Hint System</p>
                    <p>
                      Get gentle guidance without spoiling the solution. Reveal hints sequentially to train your technical problem-solving muscle.
                    </p>
                  </div>

                  {/* Optional candidate thought prompt */}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Your current thoughts or where you are stuck (Optional):
                    </label>
                    <input
                      type="text"
                      value={candidateThoughts}
                      onChange={(e) => setCandidateThoughts(e.target.value)}
                      placeholder="e.g. 'I was thinking about using a hash map but not sure how to handle duplicates...'"
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* 3 Hint Tiers */}
                  <div className="space-y-4">
                    {/* Tier 1 */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center">
                            1
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Level 1: Conceptual Direction
                          </span>
                        </div>
                        {!hints[1] && (
                          <button
                            onClick={() => handleRequestHint(1)}
                            disabled={loadingHint === 1}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50"
                          >
                            {loadingHint === 1 ? 'Thinking...' : 'Reveal Level 1'}
                          </button>
                        )}
                      </div>

                      {hints[1] ? (
                        <div className="pt-2 text-xs text-slate-700 dark:text-slate-300 space-y-2">
                          <p className="font-semibold text-emerald-600 dark:text-emerald-400">{hints[1].title}</p>
                          <p className="leading-relaxed">{hints[1].hint}</p>
                          <p className="p-2 bg-emerald-50 dark:bg-emerald-950/30 rounded text-emerald-800 dark:text-emerald-300 italic">
                            Key Rule: {hints[1].key_takeaway}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          A high-level conceptual nudge focusing on problem invariants without revealing the exact data structure.
                        </p>
                      )}
                    </div>

                    {/* Tier 2 */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 text-xs font-bold flex items-center justify-center">
                            2
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Level 2: Data Structure Guidance
                          </span>
                        </div>
                        {!hints[2] && (
                          <button
                            onClick={() => handleRequestHint(2)}
                            disabled={loadingHint === 2}
                            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50"
                          >
                            {loadingHint === 2 ? 'Thinking...' : 'Reveal Level 2'}
                          </button>
                        )}
                      </div>

                      {hints[2] ? (
                        <div className="pt-2 text-xs text-slate-700 dark:text-slate-300 space-y-2">
                          <p className="font-semibold text-amber-600 dark:text-amber-400">{hints[2].title}</p>
                          <p className="leading-relaxed">{hints[2].hint}</p>
                          <p className="p-2 bg-amber-50 dark:bg-amber-950/30 rounded text-amber-800 dark:text-amber-300 italic">
                            Takeaway: {hints[2].key_takeaway}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          Recommends the optimal data structure and mathematical representation suited to problem constraints.
                        </p>
                      )}
                    </div>

                    {/* Tier 3 */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center">
                            3
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Level 3: Algorithmic Walkthrough
                          </span>
                        </div>
                        {!hints[3] && (
                          <button
                            onClick={() => handleRequestHint(3)}
                            disabled={loadingHint === 3}
                            className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50"
                          >
                            {loadingHint === 3 ? 'Thinking...' : 'Reveal Level 3'}
                          </button>
                        )}
                      </div>

                      {hints[3] ? (
                        <div className="pt-2 text-xs text-slate-700 dark:text-slate-300 space-y-2">
                          <p className="font-semibold text-rose-600 dark:text-rose-400">{hints[3].title}</p>
                          <p className="leading-relaxed">{hints[3].hint}</p>
                          <p className="p-2 bg-rose-50 dark:bg-rose-950/30 rounded text-rose-800 dark:text-rose-300 italic">
                            Takeaway: {hints[3].key_takeaway}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          Step-by-step logic, edge case considerations, and time/space trade-offs without giving full source code.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: My Code & AI Review */}
              {drawerTab === 'mycode' && (
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        Your Solution / Algorithmic Approach
                      </label>
                      <button
                        onClick={handleAnalyzeSolution}
                        disabled={analyzingCode || !userCode.trim()}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{analyzingCode ? 'Reviewing...' : 'AI Code Review'}</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                      <label htmlFor="dsa-code-language" className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Programming language
                      </label>
                      <select
                        id="dsa-code-language"
                        value={selectedLanguage}
                        onChange={(e) => {
                          const nextLanguage = e.target.value as SupportedLanguage;
                          if (activeQuestion && userCode === getStarterCode(activeQuestion.title, selectedLanguage)) {
                            setUserCode(getStarterCode(activeQuestion.title, nextLanguage));
                          }
                          setSelectedLanguage(nextLanguage);
                        }}
                        className="w-full sm:w-52 px-3 py-2 text-xs font-semibold bg-slate-800 text-slate-100 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {SUPPORTED_LANGUAGES.map((language) => (
                          <option key={language} value={language}>{language}</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      value={userCode}
                      onChange={(e) => setUserCode(e.target.value)}
                      rows={12}
                      spellCheck={false}
                      placeholder={`Write your ${selectedLanguage} solution here...`}
                      className="w-full font-mono text-xs p-4 bg-slate-900 text-slate-100 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                    />
                    <p className="mt-2 text-[11px] text-slate-500">
                      AI Code Review will evaluate your submission as {selectedLanguage}. Code execution is not available in this editor.
                    </p>
                  </div>

                  {/* AI Review Results */}
                  {analysisResult && (
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-blue-500" />
                          <span>AI Senior Staff Engineer Review</span>
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            analysisResult.is_optimal
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400'
                          }`}
                        >
                          {analysisResult.is_optimal ? 'Optimal Solution' : 'Can Be Optimized'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-slate-700 dark:text-slate-300">
                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700">
                          <span className="text-slate-400 block text-[11px]">Estimated Time:</span>
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {analysisResult.estimated_time_complexity}
                          </span>
                        </div>
                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700">
                          <span className="text-slate-400 block text-[11px]">Estimated Space:</span>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {analysisResult.estimated_space_complexity}
                          </span>
                        </div>
                      </div>

                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {analysisResult.correctness_feedback}
                      </p>

                      {/* Edge cases */}
                      {analysisResult.edge_cases_identified?.length > 0 && (
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                            Key Edge Cases Evaluated:
                          </p>
                          <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                            {analysisResult.edge_cases_identified.map((ec, i) => (
                              <li key={i}>{ec}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Optimization suggestions */}
                      {analysisResult.optimization_suggestions?.length > 0 && (
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                            Actionable Optimization Suggestions:
                          </p>
                          <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                            {analysisResult.optimization_suggestions.map((opt, i) => (
                              <li key={i}>{opt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Personal revision notes */}
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider block mb-2">
                      Personal Problem Notes & Edge Cases
                    </label>
                    <textarea
                      value={userNotes}
                      onChange={(e) => setUserNotes(e.target.value)}
                      rows={3}
                      placeholder="Save key takeaways, tricky edge cases to remember, or patterns..."
                      className="w-full text-xs p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={handleSaveNotes}
                        disabled={notesSaving}
                        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-medium transition-colors"
                      >
                        {notesSaving ? 'Saving...' : notesSavedSuccess ? 'Saved!' : 'Save Notes'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Optimal Reference Approach */}
              {drawerTab === 'solution' && (
                <div className="space-y-6 text-sm">
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Optimal Algorithmic Approach
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {activeQuestion.expected_approach || 'Review optimal data structure trade-offs for this problem.'}
                    </p>
                    <div className="flex items-center gap-4 text-xs font-mono text-blue-600 dark:text-blue-400 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <span>Time: {activeQuestion.time_complexity || 'O(n)'}</span>
                      <span>Space: {activeQuestion.space_complexity || 'O(1)'}</span>
                    </div>
                  </div>

                  {activeQuestion.solution && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Reference Implementation
                      </h4>
                      <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed border border-slate-800">
                        {activeQuestion.solution}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. AI Question Generation Modal */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Generate Company DSA Question with Ollama
                </h3>
              </div>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Target Company */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Target Company Style
                </label>
                <select
                  value={genCompany}
                  onChange={(e) => setGenCompany(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                >
                  <option value="Amazon">Amazon (Scalability, heaps, trees, greedy)</option>
                  <option value="Google">Google (Algorithmic depth, graphs, math, DP)</option>
                  <option value="Microsoft">Microsoft (Strings, linked lists, trees, design)</option>
                  <option value="Accenture">Accenture (Core algorithms, arrays, math logic)</option>
                </select>
              </div>

              {/* DSA Topic */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  DSA Topic (25 Standard Topics)
                </label>
                <select
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                >
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Difficulty */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={genDifficulty}
                    onChange={(e) => setGenDifficulty(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Experience Level
                  </label>
                  <select
                    value={genExperience}
                    onChange={(e) => setGenExperience(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="Entry-level">Entry-level / Graduate</option>
                    <option value="Mid-level">Mid-level (SDE II)</option>
                    <option value="Senior">Senior / Staff</option>
                  </select>
                </div>
              </div>

              {/* Custom Focus */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Specific Focus Area (Optional)
                </label>
                <input
                  type="text"
                  value={genFocus}
                  onChange={(e) => setGenFocus(e.target.value)}
                  placeholder="e.g. 'Emphasize two pointers with duplicate handling and space optimization'"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerateQuestion}
                disabled={generatingQuestion}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
              >
                {generatingQuestion ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating with Ollama...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate & Add to Bank</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DSAQuestionBankPage;
