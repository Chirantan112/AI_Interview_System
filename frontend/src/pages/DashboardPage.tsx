import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../services/api';
import { DashboardStats } from '../types';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Badge } from '../components/ui/Badge';
import {
  Sparkles,
  PlaySquare,
  FileText,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Clock,
  Briefcase,
  Layers,
  ChevronRight,
  Loader2,
  Building2
} from 'lucide-react';

interface DashboardPageProps {
  onNavigate: (page: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dashboardApi.getStats();
      setStats(res.data);
    } catch (err: any) {
      console.error(err);
      setError('Could not load dashboard statistics. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading your preparation cockpit...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300">
        <p>{error || 'An error occurred while loading dashboard.'}</p>
        <button
          onClick={loadDashboard}
          className="mt-3 px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  // Find max weekly count for chart scaling
  const maxWeekly = Math.max(...stats.weekly_activity.map(a => a.count), 5);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white shadow-xl shadow-indigo-950/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Welcome Back
            </span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/30 text-[11px] font-semibold text-indigo-200">
              {stats.experience_level}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {user?.name || 'Candidate'}
          </h1>
          <p className="text-sm text-indigo-200/80 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-400" />
            Target Role: <span className="font-semibold text-white">{stats.selected_role}</span>
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('dsa')}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition flex items-center gap-2 group"
          >
            <Building2 className="w-4 h-4 text-blue-200" />
            <span>Company DSA Bank</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <button
            onClick={() => onNavigate('resume')}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm shadow-md transition flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-purple-200" />
            <span>Analyze Resume</span>
          </button>
          <button
            onClick={() => onNavigate('voice')}
            className="px-4 py-2.5 rounded-xl bg-white text-indigo-950 hover:bg-indigo-50 font-semibold text-sm shadow-md transition flex items-center gap-2 group"
          >
            <PlaySquare className="w-4 h-4 text-indigo-600" />
            <span>Voice Mock</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <button
            onClick={() => onNavigate('practice')}
            className="px-4 py-2.5 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-white border border-indigo-500/40 font-semibold text-sm transition flex items-center gap-2"
          >
            <span>Q&A Practice</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Practiced
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.total_practiced}
            </span>
            <span className="text-xs font-medium text-slate-500">Answers Evaluated</span>
          </div>
          <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(stats.total_practiced * 5, 100)}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Completion Rate
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.completion_percentage}%
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {stats.questions_completed} Mastered
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${stats.completion_percentage}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Average Score
            </span>
            <div className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.average_score.toFixed(1)}
              <span className="text-xs font-normal text-slate-400 ml-1">/10</span>
            </div>
            <span className="text-[11px] text-slate-500">AI rubric average</span>
          </div>
          <ScoreGauge score={stats.average_score} size="sm" showLabel={false} />
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Study Notes
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.total_notes}
            </span>
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Knowledge Base
            </span>
          </div>
          <p className="mt-3 text-[11px] text-slate-500 truncate">
            {stats.total_notes > 0 ? 'Active Notion notes' : 'No notes created yet'}
          </p>
        </div>
      </div>

      {/* Main Grid: Weekly Chart & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Weekly Activity Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Preparation Activity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Evaluations submitted in the last 7 days
              </p>
            </div>
            <button
              onClick={() => onNavigate('progress')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>Full Analytics</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-44 flex items-end justify-between gap-3 pt-6 px-2">
            {stats.weekly_activity.map((day, idx) => {
              const heightPct = Math.round((day.count / maxWeekly) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <div className="text-[10px] font-semibold text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                    {day.count}
                  </div>
                  <div className="w-full max-w-[42px] bg-slate-100 dark:bg-slate-800 rounded-t-xl h-28 relative flex items-end overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-indigo-600 to-indigo-400 dark:from-indigo-600 dark:to-indigo-500 rounded-t-xl transition-all duration-700 ease-out group-hover:brightness-110"
                      style={{ height: `${Math.max(heightPct, 6)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {day.date}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Recommendations */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Target Weak Areas
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            AI recommendations dynamically derived from your evaluation history.
          </p>

          <div className="space-y-3 flex-1">
            {stats.recommended_areas.map((rec, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {rec.area}
                  </span>
                  <Badge
                    variant={rec.priority === 'High' ? 'error' : rec.priority === 'Medium' ? 'warning' : 'neutral'}
                    size="sm"
                  >
                    {rec.priority} Priority
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                  {rec.reason}
                </p>
                <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                  <span>Action:</span> {rec.action_plan}
                </p>
              </div>
            ))}
          </div>

          <button
            onClick={() => onNavigate('practice')}
            className="mt-4 w-full py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition flex items-center justify-center gap-1.5"
          >
            <span>Practice Weak Topics Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Two Column: Recent Sessions & Recent Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Practice Sessions */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PlaySquare className="w-4 h-4 text-indigo-500" />
              Recent Practice Sessions
            </h3>
            <button
              onClick={() => onNavigate('practice')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Start New
            </button>
          </div>

          {stats.recent_sessions.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              <p>No practice sessions completed yet.</p>
              <button
                onClick={() => onNavigate('practice')}
                className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm"
              >
                Launch First Session
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {stats.recent_sessions.map((s) => (
                <div key={s.id} className="py-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {s.job_role}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>{s.interview_type}</span>
                      <span>•</span>
                      <span className="capitalize">{s.difficulty}</span>
                      <span>•</span>
                      <span>{new Date(s.started_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    {s.average_score !== null ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {s.average_score} / 10
                      </span>
                    ) : (
                      <Badge variant="neutral">In Progress</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Study Notes */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-500" />
              Recent Study Notes
            </h3>
            <button
              onClick={() => onNavigate('notes')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              All Notes
            </button>
          </div>

          {stats.recent_notes.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              <p>No study notes created yet.</p>
              <button
                onClick={() => onNavigate('notes')}
                className="mt-3 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold shadow-sm"
              >
                Create Study Note
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {stats.recent_notes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => onNavigate('notes')}
                  className="py-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-2 rounded-xl transition"
                >
                  <div className="truncate max-w-[80%]">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {n.title}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <Badge variant="neutral" size="sm">{n.category}</Badge>
                      <span>{new Date(n.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
