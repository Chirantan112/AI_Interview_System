import React, { useEffect, useState } from 'react';
import { progressApi } from '../services/api';
import { ProgressOverview } from '../types';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Badge } from '../components/ui/Badge';
import {
  BarChart3,
  TrendingUp,
  Sparkles,
  Award,
  CheckCircle2,
  AlertTriangle,
  PlaySquare,
  FileText,
  Target,
  ArrowRight,
  Loader2
} from 'lucide-react';

interface ProgressPageProps {
  onNavigate: (page: string) => void;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({ onNavigate }) => {
  const [data, setData] = useState<ProgressOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await progressApi.getOverview();
      setData(res.data);
    } catch (err) {
      console.error(err);
      setError('Could not load progress overview.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Crunching your evaluation statistics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300">
        <p>{error || 'An error occurred.'}</p>
        <button
          onClick={loadProgress}
          className="mt-3 px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
          <BarChart3 className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
          Progress & Readiness Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Measurable preparation trajectory derived strictly from real practice submissions and evaluations.
        </p>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-400 block">Questions Attempted</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 block">
            {data.total_attempted}
          </span>
          <span className="text-[11px] text-slate-500">Evaluations graded</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-400 block">Mastered / Completed</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 block">
            {data.total_completed}
          </span>
          <span className="text-[11px] text-slate-500">Target completed</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-400 block">Average Score</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 block">
            {data.average_score.toFixed(1)}
            <span className="text-xs text-slate-400 font-normal"> / 10</span>
          </span>
          <span className="text-[11px] text-slate-500">Cumulative AI score</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-400 block">Completed Sessions</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 block">
            {data.sessions_completed}
          </span>
          <span className="text-[11px] text-slate-500">Mock practice sprints</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-400 block">Study Notes</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-purple-600 dark:text-purple-400 mt-1 block">
            {data.total_notes}
          </span>
          <span className="text-[11px] text-slate-500">Knowledge entries</span>
        </div>
      </div>

      {/* Score Trajectory Trend */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              Evaluation Score Trajectory Over Time
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Chronological score progression of recent practice submissions</p>
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase">Last 20 answers</span>
        </div>

        {data.score_trend.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-xs text-slate-400">
            Submit your first answer in Practice Mode to start generating score trends.
          </div>
        ) : (
          <div className="pt-6 pb-2">
            <div className="h-44 flex items-end gap-2 sm:gap-3 px-2 border-b border-slate-100 dark:border-slate-800">
              {data.score_trend.map((point, idx) => {
                const heightPct = Math.round((point.score / 10) * 100);
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 group min-w-[20px]">
                    <div className="text-[9px] font-bold text-slate-400 group-hover:text-indigo-600 transition">
                      {point.score}
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-md h-32 relative flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-md transition-all duration-500 ${
                          point.score >= 8 ? 'bg-emerald-500' : point.score >= 6 ? 'bg-indigo-500' : 'bg-amber-500'
                        }`}
                        style={{ height: `${Math.max(heightPct, 8)}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 whitespace-nowrap overflow-hidden">
                      {point.date}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Two Column: Topic Breakdown & Difficulty Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Performance by Topic */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-purple-500" />
            Performance by Topic
          </h3>
          <p className="text-xs text-slate-500">
            Identifies strong competencies and weak topics based on average score.
          </p>

          {data.topic_performance.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No topic practice data recorded yet.
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {data.topic_performance.map((tp, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{tp.topic}</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {tp.avg_score.toFixed(1)} / 10 ({tp.attempted} attempts)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        tp.avg_score >= 8 ? 'bg-emerald-500' : tp.avg_score >= 6 ? 'bg-indigo-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${(tp.avg_score / 10) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Performance by Difficulty */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            Performance by Difficulty Level
          </h3>
          <p className="text-xs text-slate-500">
            Average accuracy across Easy, Medium, and Hard tiers.
          </p>

          {data.difficulty_performance.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No difficulty performance data available yet.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 pt-4">
              {['Easy', 'Medium', 'Hard'].map((diff) => {
                const match = data.difficulty_performance.find(d => d.difficulty.toLowerCase() === diff.toLowerCase());
                const avg = match ? match.avg_score : 0;
                const count = match ? match.attempted : 0;
                return (
                  <div key={diff} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 text-center space-y-2">
                    <Badge variant={diff === 'Easy' ? 'success' : diff === 'Medium' ? 'warning' : 'error'}>
                      {diff}
                    </Badge>
                    <div className="text-2xl font-black text-slate-900 dark:text-white">
                      {avg.toFixed(1)}
                    </div>
                    <span className="text-[10px] text-slate-400 block">{count} questions answered</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* AI Tailored Strategic Recommendations */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            AI Preparation Action Plan & Recommendations
          </h3>
        </div>
        <p className="text-xs text-slate-500">
          Personalized guidance synthesized from your weakest evaluation topics and response gaps.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {data.ai_recommendations.map((rec, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {rec.area}
                </h4>
                <Badge variant={rec.priority === 'High' ? 'error' : rec.priority === 'Medium' ? 'warning' : 'neutral'}>
                  {rec.priority} Priority
                </Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {rec.reason}
              </p>
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-xs text-indigo-600 dark:text-indigo-400 font-semibold flex items-center justify-between">
                <span>Action: {rec.action_plan}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
