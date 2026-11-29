import React, { useState, useEffect } from 'react';
import { resumeApi } from '../services/api';
import { Resume, ResumeAnalysis } from '../types';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Badge } from '../components/ui/Badge';
import {
  FileText,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Copy,
  Trash2,
  ArrowRight,
  TrendingUp,
  Target,
  Layers,
  Clock,
  Briefcase,
  Loader2,
  FileCheck,
  Building,
  RefreshCw,
  Info
} from 'lucide-react';

interface ResumeAnalyzerPageProps {
  onNavigate: (page: string, state?: any) => void;
}

export const ResumeAnalyzerPage: React.FC<ResumeAnalyzerPageProps> = ({ onNavigate }) => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [analyses, setAnalyses] = useState<ResumeAnalysis[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<ResumeAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Analysis form state
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [targetCompany, setTargetCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Drag and drop state
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    loadResumes();
  }, []);

  const loadResumes = async () => {
    try {
      setLoading(true);
      const res = await resumeApi.getAll();
      setResumes(res.data);
      if (res.data.length > 0 && !selectedResume) {
        handleSelectResume(res.data[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectResume = async (resume: Resume) => {
    setSelectedResume(resume);
    try {
      const aRes = await resumeApi.getAnalyses(resume.id);
      setAnalyses(aRes.data);
      if (aRes.data.length > 0) {
        setSelectedAnalysis(aRes.data[0]);
      } else {
        setSelectedAnalysis(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx' && ext !== 'doc') {
      setUploadError('Only PDF and DOCX documents are supported.');
      return;
    }

    try {
      setUploading(true);
      const res = await resumeApi.upload(file);
      await loadResumes();
      handleSelectResume(res.data);
    } catch (err: any) {
      console.error(err);
      setUploadError(err.response?.data?.detail || 'Failed to upload and parse resume.');
    } finally {
      setUploading(false);
    }
  };

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResume) return;
    if (jobDescription.trim().length < 30) {
      setAnalysisError('Please paste a job description with at least 30 characters.');
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await resumeApi.analyze(selectedResume.id, {
        target_role: targetRole.trim(),
        target_company: targetCompany.trim() || undefined,
        job_description: jobDescription.trim(),
      });
      setSelectedAnalysis(res.data);
      const aRes = await resumeApi.getAnalyses(selectedResume.id);
      setAnalyses(aRes.data);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.response?.data?.detail || 'ATS Analysis failed. Ensure Ollama is running.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteResume = async (id: number) => {
    if (!confirm('Are you sure you want to delete this resume and its analysis history?')) return;
    try {
      await resumeApi.delete(id);
      const remaining = resumes.filter(r => r.id !== id);
      setResumes(remaining);
      if (remaining.length > 0) {
        handleSelectResume(remaining[0]);
      } else {
        setSelectedResume(null);
        setSelectedAnalysis(null);
        setAnalyses([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <FileCheck className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Resume Analyzer & ATS Compatibility
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Local PDF & DOCX parsing, transparent ATS keyword scoring, and high-impact resume enhancement.
          </p>
        </div>

        {selectedResume && (
          <label className="cursor-pointer px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition flex items-center gap-2 shadow-sm">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Another Resume</span>
            <input
              type="file"
              accept=".pdf,.docx,.doc"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            />
          </label>
        )}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Upload / Resume Selector (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Upload Area */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
            }}
            className={`p-6 rounded-3xl border-2 border-dashed text-center transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>

            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
              Upload Resume Document
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Drag & drop or browse from device (PDF or DOCX, max 10MB)
            </p>

            <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 transition">
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Parsing Document...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Select File</span>
                </>
              )}
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                disabled={uploading}
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
            </label>

            {uploadError && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                {uploadError}
              </div>
            )}
          </div>

          {/* Uploaded Resumes List */}
          {resumes.length > 0 && (
            <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                <span>Your Resumes ({resumes.length})</span>
              </div>

              <div className="space-y-2">
                {resumes.map((r) => {
                  const isSelected = selectedResume?.id === r.id;
                  return (
                    <div
                      key={r.id}
                      onClick={() => handleSelectResume(r)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                          : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <FileText className={`w-5 h-5 flex-shrink-0 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {r.filename}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {(r.file_size / 1024).toFixed(0)} KB • {new Date(r.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {r.latest_analysis && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
                            {r.latest_analysis.overall_score}%
                          </span>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteResume(r.id); }}
                          title="Delete Resume"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Extracted Metadata Summary Card */}
          {selectedResume && (
            <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-500" />
                Parsed Resume Sections
              </h4>

              <div className="space-y-1 text-slate-600 dark:text-slate-400 text-[11px]">
                <p><strong>Candidate Name:</strong> {selectedResume.parsed_data.name || 'Candidate'}</p>
                {selectedResume.parsed_data.email && <p><strong>Email:</strong> {selectedResume.parsed_data.email}</p>}
                {selectedResume.parsed_data.phone && <p><strong>Phone:</strong> {selectedResume.parsed_data.phone}</p>}
                <p><strong>Word Count:</strong> {selectedResume.parsed_data.word_count} words</p>
              </div>

              {selectedResume.parsed_data.skills && selectedResume.parsed_data.skills.length > 0 && (
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1.5 text-[11px]">
                    Extracted Technical Skills ({selectedResume.parsed_data.skills.length}):
                  </span>
                  <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                    {selectedResume.parsed_data.skills.map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-300">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Analysis Form & ATS Results (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Analysis Form */}
          {selectedResume ? (
            <form onSubmit={handleRunAnalysis} className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Run ATS Compatibility Analysis
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  Targeted against your chosen job opening
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Target Job Role
                  </label>
                  <input
                    type="text"
                    required
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer, DevOps Lead..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Target Company (Optional)
                  </label>
                  <input
                    type="text"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                    placeholder="e.g. Google, Amazon, Stripe..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Job Description / Requirements
                </label>
                <textarea
                  required
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description, required technical competencies, responsibilities, and qualifications..."
                  className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-400">
                  Calculates weighted score across skills (30%), keywords (25%), experience (20%), education (10%), formatting (15%).
                </span>
                <button
                  type="submit"
                  disabled={analyzing}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-2 disabled:opacity-50"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Analyzing ATS Match...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Calculate ATS Compatibility</span>
                    </>
                  )}
                </button>
              </div>

              {analysisError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                  {analysisError}
                </div>
              )}
            </form>
          ) : (
            <div className="p-12 text-center rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 text-sm">
              Upload a resume on the left to begin your ATS compatibility evaluation.
            </div>
          )}

          {/* ATS Analysis Results Display */}
          {selectedAnalysis && (
            <div className="space-y-6 animate-fade-in">
              {/* Overall Score Header Card */}
              <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-6">
                    <ScoreGauge score={selectedAnalysis.overall_score} maxScore={100} size="lg" label="ATS Compatibility" />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                          Analysis for {selectedAnalysis.target_role}
                        </span>
                        {selectedAnalysis.target_company && (
                          <Badge variant="purple" size="sm">@{selectedAnalysis.target_company}</Badge>
                        )}
                      </div>
                      <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                        {selectedAnalysis.overall_score >= 80 ? 'High ATS Match' : selectedAnalysis.overall_score >= 60 ? 'Moderate ATS Match' : 'Low ATS Match'}
                      </h3>
                      <p className="text-xs text-slate-500 max-w-sm">
                        Analyzed on {new Date(selectedAnalysis.created_at).toLocaleDateString()} against job description specifications.
                      </p>
                    </div>
                  </div>

                  {/* Category Weight Breakdown Bars */}
                  <div className="w-full sm:w-64 space-y-2.5">
                    {[
                      { label: 'Skills Match', val: selectedAnalysis.category_scores.skills_score, weight: '30%' },
                      { label: 'Keywords Match', val: selectedAnalysis.category_scores.keywords_score, weight: '25%' },
                      { label: 'Experience Relevance', val: selectedAnalysis.category_scores.experience_score, weight: '20%' },
                      { label: 'Education Relevance', val: selectedAnalysis.category_scores.education_score, weight: '10%' },
                      { label: 'Format & Readability', val: selectedAnalysis.category_scores.formatting_score, weight: '15%' },
                    ].map((c, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {c.label} <span className="text-slate-400 font-normal">({c.weight})</span>
                          </span>
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {c.val.toFixed(0)}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              c.val >= 75 ? 'bg-emerald-500' : c.val >= 55 ? 'bg-indigo-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${c.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ATS Disclaimer */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <Info className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                  <span>
                    <strong>Important Notice:</strong> This score represents an estimated algorithmic & semantic ATS compatibility evaluation, not a guarantee of passing any specific employer's proprietary screening software.
                  </span>
                </div>
              </div>

              {/* Keywords Comparison: Matched vs Missing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Matched Keywords ({selectedAnalysis.matched_keywords.length})
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                    {selectedAnalysis.matched_keywords.map((kw, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-3xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      Missing Keywords ({selectedAnalysis.missing_keywords.length})
                    </h4>
                    {selectedAnalysis.missing_keywords.length > 0 && (
                      <button
                        onClick={() => onNavigate('practice', { topic: selectedAnalysis.missing_keywords[0], role: selectedAnalysis.target_role })}
                        className="text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:underline flex items-center gap-1"
                      >
                        <span>Practice Gaps</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                    {selectedAnalysis.missing_keywords.map((kw, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-xs font-semibold text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Strengths, Weaknesses, Recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Key Strengths
                  </h4>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-2 list-disc list-inside">
                    {selectedAnalysis.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Areas to Strengthen
                  </h4>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-2 list-disc list-inside">
                    {selectedAnalysis.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4" />
                    Actionable Tips
                  </h4>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-2 list-disc list-inside">
                    {selectedAnalysis.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Side-by-Side Bullet Point Enhancements (Google XYZ style) */}
              {selectedAnalysis.improved_bullets && selectedAnalysis.improved_bullets.length > 0 && (
                <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-500" />
                      Measurable Bullet Point Improvements (Original vs Suggested)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Rewritten into high-impact accomplishment bullets with action verbs without fabricating qualifications.
                    </p>
                  </div>

                  <div className="space-y-4 pt-1">
                    {selectedAnalysis.improved_bullets.map((bullet, idx) => (
                      <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          {/* Original */}
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">
                              Original Bullet
                            </span>
                            <p className="text-slate-700 dark:text-slate-300 italic">
                              "{bullet.original}"
                            </p>
                          </div>

                          {/* Improved */}
                          <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                High-Impact Revision (Google XYZ)
                              </span>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(bullet.improved);
                                  alert('Copied revised bullet point to clipboard!');
                                }}
                                className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </button>
                            </div>
                            <p className="text-indigo-950 dark:text-indigo-200 font-medium">
                              "{bullet.improved}"
                            </p>
                          </div>
                        </div>

                        {bullet.rationale && (
                          <div className="text-[11px] text-slate-500 flex items-baseline gap-1.5">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">Rationale:</span>
                            <span>{bullet.rationale}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Version Comparison & Past Analyses History */}
              {analyses.length > 1 && (
                <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Past Analyses for this Resume ({analyses.length})
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {analyses.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => setSelectedAnalysis(a)}
                        className={`py-3 flex items-center justify-between cursor-pointer px-2 rounded-xl transition ${
                          selectedAnalysis.id === a.id ? 'bg-indigo-50/50 dark:bg-indigo-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {a.target_role} {a.target_company ? `@ ${a.target_company}` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {new Date(a.created_at).toLocaleString()}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {a.overall_score}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
