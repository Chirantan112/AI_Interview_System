import React, { useState, useEffect } from 'react';
import { roadmapApi, resumeApi } from '../services/api';
import { PreparationRoadmap, Resume } from '../types';
import { Badge } from '../components/ui/Badge';
import {
  Map,
  Sparkles,
  Target,
  CheckCircle2,
  AlertTriangle,
  PlaySquare,
  ArrowRight,
  FileCheck,
  RefreshCw,
  Loader2,
  Calendar,
  Layers
} from 'lucide-react';

interface RoadmapPageProps {
  onNavigate: (page: string, state?: any) => void;
}

export const RoadmapPage: React.FC<RoadmapPageProps> = ({ onNavigate }) => {
  const [roadmap, setRoadmap] = useState<PreparationRoadmap | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadRoadmapAndResumes();
  }, []);

  const loadRoadmapAndResumes = async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch resumes
      try {
        const rRes = await resumeApi.getAll();
        setResumes(rRes.data);
        if (rRes.data.length > 0) setSelectedResumeId(rRes.data[0].id);
      } catch (e) {
        console.error(e);
      }

      // Fetch active roadmap
      try {
        const res = await roadmapApi.getLatest();
        setRoadmap(res.data);
      } catch (e: any) {
        if (e.response?.status === 404) {
          // No roadmap exists yet, auto generate one
          handleGenerateRoadmap();
        } else {
          setError('Failed to load roadmap.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateRoadmap = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await roadmapApi.generate({
        resume_id: selectedResumeId,
      });
      setRoadmap(res.data);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to synthesize roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Synthesizing personalized preparation roadmap...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Map className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Personalized Preparation Roadmap
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Integrated milestones derived directly from your resume skill gaps and mock interview weaknesses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {resumes.length > 0 && (
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {resumes.map(r => (
                <option key={r.id} value={r.id}>Resume: {r.filename}</option>
              ))}
            </select>
          )}

          <button
            onClick={handleGenerateRoadmap}
            disabled={generating}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Regenerating...' : 'Regenerate Roadmap'}</span>
          </button>
        </div>
      </div>

      {error && !roadmap && (
        <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm space-y-2">
          <p>{error}</p>
          <button
            onClick={handleGenerateRoadmap}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
          >
            Generate Initial Roadmap
          </button>
        </div>
      )}

      {roadmap && (
        <div className="space-y-8 animate-fade-in">
          {/* Top Overview Banner */}
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Targeted Career Strategy
              </span>
              <span className="text-xs text-indigo-200/70">
                Generated {new Date(roadmap.created_at).toLocaleDateString()}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Action Plan for {roadmap.target_role}
            </h2>

            <p className="text-xs sm:text-sm text-indigo-200/80 max-w-2xl leading-relaxed">
              Synthesized by cross-referencing identified resume keyword gaps, actual low-scoring practice topics, and voice communication performance.
            </p>

            {roadmap.skill_gaps.length > 0 && (
              <div className="pt-2">
                <span className="text-xs font-bold uppercase text-indigo-300 block mb-2">
                  Targeted Skill Gaps:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {roadmap.skill_gaps.map((gap, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-indigo-800/60 border border-indigo-700 text-xs font-medium text-indigo-100">
                      {gap}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recommended Practice Topics Grid with Direct Launch buttons */}
          <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-600" />
                  Prioritized Technical Practice Topics
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any topic to immediately launch an interactive mock question practice session.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {roadmap.recommended_topics.map((t, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {t.topic}
                      </span>
                      <Badge variant={t.priority === 'High' ? 'error' : t.priority === 'Medium' ? 'warning' : 'neutral'}>
                        {t.priority} Priority
                      </Badge>
                    </div>
                    <Badge variant="purple" size="sm">{t.category}</Badge>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                      {t.rationale}
                    </p>
                  </div>

                  <button
                    onClick={() => onNavigate('practice', { topic: t.topic, role: roadmap.target_role })}
                    className="mt-2 w-full py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-indigo-600 dark:text-indigo-300 text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <PlaySquare className="w-3.5 h-3.5" />
                    <span>Practice Topic in Mock Session</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action Plan Milestones (Markdown formatted) */}
          <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-600" />
              Strategic Preparation Schedule & Milestones
            </h3>

            <div className="prose dark:prose-invert max-w-none text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line font-sans">
              {roadmap.action_plan}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
