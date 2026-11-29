import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../services/api';
import { JobRole, ExperienceLevel, InterviewType, DifficultyLevel } from '../types';
import {
  Briefcase,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Zap,
  Code,
  Shield,
  Loader2,
  Check
} from 'lucide-react';

interface RoleSelectionPageProps {
  onNavigate: (page: string) => void;
}

const PREDEFINED_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Python Developer',
  'Java Developer',
  'Software Engineer',
  'DevOps Engineer',
  'AI Engineer',
  'Machine Learning Engineer',
  'Data Scientist',
  'Data Analyst',
  'HR Interview Preparation',
];

export const RoleSelectionPage: React.FC<RoleSelectionPageProps> = ({ onNavigate }) => {
  const { preference, updatePreference } = useAuth();

  const [selectedRole, setSelectedRole] = useState<string>(preference?.job_role || 'Full Stack Developer');
  const [customRole, setCustomRole] = useState<string>('');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(preference?.experience_level || 'Intermediate');
  const [preferredDifficulty, setPreferredDifficulty] = useState<DifficultyLevel>(preference?.preferred_difficulty || 'Medium');
  const [interviewType, setInterviewType] = useState<InterviewType>(preference?.interview_type || 'Mixed');

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (preference) {
      if (!PREDEFINED_ROLES.includes(preference.job_role)) {
        setIsCustom(true);
        setCustomRole(preference.job_role);
      } else {
        setSelectedRole(preference.job_role);
        setIsCustom(false);
      }
      setExperienceLevel(preference.experience_level);
      setPreferredDifficulty(preference.preferred_difficulty);
      setInterviewType(preference.interview_type);
    }
  }, [preference]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalRole = isCustom ? customRole.trim() : selectedRole;
    if (!finalRole) return;

    try {
      setSaving(true);
      await updatePreference({
        job_role: finalRole,
        experience_level: experienceLevel,
        preferred_difficulty: preferredDifficulty,
        interview_type: interviewType,
      });
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onNavigate('dashboard');
      }, 800);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Target Job Role & Interview Preferences
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Customize your AI interview questions, difficulty grading, and practice modes.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Step 1: Select Job Role */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Select Your Desired Role
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsCustom(!isCustom)}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {isCustom ? 'Pick from predefined roles' : '+ Custom Job Role'}
            </button>
          </div>

          {!isCustom ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {PREDEFINED_ROLES.map((role) => {
                const isSelected = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 font-semibold shadow-sm shadow-indigo-500/10 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-medium">{role}</span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Custom Role Title
              </label>
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="e.g. Embedded Firmware Engineer, Solutions Architect..."
                required={isCustom}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Step 2: Experience Level */}
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
              2
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Target Seniority / Experience Level
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { id: 'Beginner', title: 'Beginner / Entry Level', desc: '0-2 years. Fundamentals, core algorithms, syntax, and behavioral foundations.' },
              { id: 'Intermediate', title: 'Intermediate / Mid-Level', desc: '2-5 years. Architecture tradeoffs, performance tuning, and cross-functional leadership.' },
              { id: 'Advanced', title: 'Advanced / Senior / Staff', desc: '5+ years. Distributed systems, high scalability, organizational impact, and deep technical mastery.' },
            ].map((lvl) => {
              const isSelected = experienceLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setExperienceLevel(lvl.id as ExperienceLevel)}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 font-semibold ring-2 ring-indigo-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{lvl.title}</span>
                    {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{lvl.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Interview Type & Default Difficulty */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
              Primary Interview Focus
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Technical', 'HR', 'Behavioral', 'Mixed'] as InterviewType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setInterviewType(type)}
                  className={`p-3 rounded-xl border text-center text-xs font-semibold transition ${
                    interviewType === type
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {type} Round
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
              Default Difficulty Tier
            </h3>
            <div className="grid grid-cols-3 gap-2.5">
              {(['Easy', 'Medium', 'Hard'] as DifficultyLevel[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setPreferredDifficulty(diff)}
                  className={`p-3 rounded-xl border text-center text-xs font-semibold transition ${
                    preferredDifficulty === diff
                      ? diff === 'Easy' ? 'border-emerald-600 bg-emerald-600 text-white' :
                        diff === 'Medium' ? 'border-indigo-600 bg-indigo-600 text-white' :
                        'border-rose-600 bg-rose-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 transition flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Preferences...</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Preferences Saved!</span>
              </>
            ) : (
              <>
                <span>Save & Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
