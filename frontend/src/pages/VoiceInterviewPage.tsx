import React, { useState, useEffect, useRef } from 'react';
import { voiceApi } from '../services/api';
import { speechRecognitionService } from '../services/speechRecognition';
import { speechSynthesisService } from '../services/speechSynthesis';
import { VoiceInterview, VoiceEvaluationSummary, InterviewType, DifficultyLevel } from '../types';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Badge } from '../components/ui/Badge';
import {
  Mic,
  MicOff,
  Volume2,
  Play,
  Pause,
  RotateCcw,
  Square,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  Clock,
  Settings2,
  Info,
  Loader2,
  User,
  Bot,
  Trash2,
  Sliders,
  History,
  MessageSquare,
  X
} from 'lucide-react';

interface VoiceInterviewPageProps {
  onNavigate: (page: string, state?: any) => void;
}

const LANGUAGES = [
  { code: 'en-IN', name: 'English (India)' },
  { code: 'hi-IN', name: 'Hindi (India) - हिन्दी' },
  { code: 'kn-IN', name: 'Kannada (India) - ಕನ್ನಡ' },
];

const CATEGORIES: InterviewType[] = ['Technical', 'HR', 'Behavioral', 'DSA', 'System Design', 'Mixed'];
const DURATIONS = [10, 15, 25, 45];

const formatElapsed = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const VoiceInterviewPage: React.FC<VoiceInterviewPageProps> = ({ onNavigate }) => {
  // Session Configuration State
  const [inSession, setInSession] = useState(false);
  const [role, setRole] = useState('Full Stack Developer');
  const [company, setCompany] = useState('');
  const [category, setCategory] = useState<InterviewType>('Technical');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [duration, setDuration] = useState(15);
  const [selectedLanguage, setSelectedLanguage] = useState('en-IN');
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  // History State
  const [pastSessions, setPastSessions] = useState<VoiceInterview[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Active Interview Session State
  const [session, setSession] = useState<VoiceInterview | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [questionIndex, setQuestionIndex] = useState(1);
  const [isFollowup, setIsFollowup] = useState(false);
  const [lastTurnFeedback, setLastTurnFeedback] = useState<string | null>(null);
  const [candidateSpeech, setCandidateSpeech] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [submittingTurn, setSubmittingTurn] = useState(false);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  // Voice Synthesizer Settings
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [speechRate, setSpeechRate] = useState(1.0);
  const [speechPitch, setSpeechPitch] = useState(1.0);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showAudioSettings, setShowAudioSettings] = useState(false);

  // Completed Session Evaluation State
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [evaluation, setEvaluation] = useState<VoiceEvaluationSummary | null>(null);

  // Browser support flags
  const [recognitionSupported, setRecognitionSupported] = useState(true);
  const [synthesisSupported, setSynthesisSupported] = useState(true);

  const transcriptContainerRef = useRef<HTMLDivElement>(null);
  const baseSpeechRef = useRef<string>('');
  const answerTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Load browser capabilities & voices reactively
  useEffect(() => {
    setRecognitionSupported(speechRecognitionService.isSupported());
    setSynthesisSupported(speechSynthesisService.isSupported());

    let unsubscribeVoices = () => {};
    if (speechSynthesisService.isSupported()) {
      unsubscribeVoices = speechSynthesisService.onVoicesChanged((vList) => {
        setVoices(vList);
        if (vList.length > 0) {
          const best = speechSynthesisService.findBestVoiceForLanguage(selectedLanguage);
          if (best) {
            setSelectedVoiceURI((prev) => prev || best.voiceURI);
          }
        }
      });
    }

    loadHistory();

    return () => {
      unsubscribeVoices();
      speechRecognitionService.abort();
      speechSynthesisService.stop();
    };
  }, []);

  // Update auto-matched voice when language changes
  useEffect(() => {
    if (voices.length > 0) {
      const best = speechSynthesisService.findBestVoiceForLanguage(selectedLanguage);
      if (best) {
        setSelectedVoiceURI(best.voiceURI);
      }
    }
  }, [selectedLanguage, voices]);

  // Scroll ONLY the transcript container when new turns arrive (never hijack window scroll while typing!)
  useEffect(() => {
    if (transcriptContainerRef.current) {
      transcriptContainerRef.current.scrollTop = transcriptContainerRef.current.scrollHeight;
    }
  }, [session?.transcripts?.length]);

  // Active session elapsed timer
  useEffect(() => {
    if (!inSession || sessionCompleted) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [inSession, sessionCompleted]);

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await voiceApi.getHistory();
      setPastSessions(res.data || []);
    } catch {
      // Ignore silent history fetch errors
    } finally {
      setLoadingHistory(false);
    }
  };

  const getSelectedVoiceObj = (): SpeechSynthesisVoice | null => {
    if (!selectedVoiceURI) return null;
    return voices.find((v) => v.voiceURI === selectedVoiceURI) || null;
  };

  // Start interview session
  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    setStarting(true);
    setStartError(null);

    try {
      const res = await voiceApi.start({
        job_role: role.trim(),
        target_company: company.trim() || undefined,
        interview_category: category,
        difficulty: difficulty,
        duration_minutes: duration,
        language: selectedLanguage,
      });

      setSession(res.data);
      const firstQ = res.data.transcripts.find((t) => t.speaker === 'interviewer')?.message || '';
      setCurrentQuestion(firstQ);
      setQuestionIndex(1);
      setIsFollowup(false);
      setLastTurnFeedback(null);
      setCandidateSpeech('');
      baseSpeechRef.current = '';
      setElapsedSeconds(0);
      setConfirmEndOpen(false);
      setTurnError(null);
      setInSession(true);
      setSessionCompleted(false);
      setEvaluation(null);

      if (autoSpeak && firstQ) {
        speakText(firstQ);
      }
    } catch (err: any) {
      console.error(err);
      setStartError(err.response?.data?.detail || 'Failed to start voice interview session.');
    } finally {
      setStarting(false);
    }
  };

  // Text to Speech playback
  const speakText = (text: string) => {
    if (!synthesisSupported || !text) return;
    setIsSpeaking(true);
    setIsPaused(false);
    speechSynthesisService.speak(text, {
      voice: getSelectedVoiceObj(),
      rate: speechRate,
      pitch: speechPitch,
      lang: selectedLanguage,
      onStart: () => {
        setIsSpeaking(true);
        setIsPaused(false);
      },
      onPause: () => setIsPaused(true),
      onResume: () => setIsPaused(false),
      onEnd: () => {
        setIsSpeaking(false);
        setIsPaused(false);
      },
      onError: () => {
        setIsSpeaking(false);
        setIsPaused(false);
      },
    });
  };

  const handleTogglePauseSpeaking = () => {
    if (!isSpeaking) return;
    if (isPaused) {
      speechSynthesisService.resume();
      setIsPaused(false);
    } else {
      speechSynthesisService.pause();
      setIsPaused(true);
    }
  };

  const handleStopSpeaking = () => {
    speechSynthesisService.stop();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  // Speech Recognition listener toggle (preserves prior typed/spoken words!)
  const toggleListening = () => {
    if (submittingTurn || completing) return;

    if (isListening) {
      speechRecognitionService.stop();
      setIsListening(false);
    } else {
      // Stop speech playback when candidate begins speaking
      speechSynthesisService.stop();
      setIsSpeaking(false);
      setIsPaused(false);
      setTurnError(null);

      // Snapshot existing answer text so new dictation appends cleanly instead of overwriting
      baseSpeechRef.current = candidateSpeech.trim();

      const ok = speechRecognitionService.start(
        {
          onStart: () => setIsListening(true),
          onResult: (recognizedText: string) => {
            const prefix = baseSpeechRef.current;
            const combined = prefix
              ? recognizedText
                ? `${prefix} ${recognizedText}`
                : prefix
              : recognizedText;
            setCandidateSpeech(combined);
          },
          onError: (err: string) => {
            setTurnError(err);
            setIsListening(false);
          },
          onEnd: () => setIsListening(false),
        },
        selectedLanguage
      );

      if (!ok) setIsListening(false);
    }
  };

  // Pause mic automatically if user starts manually editing text so speech callbacks don't overwrite edits
  const handleManualTextChange = (value: string) => {
    if (isListening) {
      speechRecognitionService.stop();
      setIsListening(false);
    }
    setCandidateSpeech(value);
  };

  // Submit candidate answer turn
  const handleSubmitTurn = async () => {
    if (!candidateSpeech.trim() || !session || submittingTurn || completing) return;

    if (isListening) {
      speechRecognitionService.stop();
      setIsListening(false);
    }
    speechSynthesisService.stop();
    setIsSpeaking(false);
    setIsPaused(false);

    setSubmittingTurn(true);
    setTurnError(null);

    const speechText = candidateSpeech.trim();
    setCandidateSpeech('');
    baseSpeechRef.current = '';

    try {
      const res = await voiceApi.sendTurn(session.id, {
        candidate_speech: speechText,
        question_index: questionIndex,
      });

      const refreshed = await voiceApi.getById(session.id);
      setSession(refreshed.data);

      setCurrentQuestion(res.data.interviewer_question);
      setQuestionIndex(res.data.question_index);
      setIsFollowup(res.data.is_followup);
      setLastTurnFeedback(res.data.interviewer_feedback || null);

      if (autoSpeak) {
        speakText(res.data.interviewer_question);
      }
    } catch (err: any) {
      console.error(err);
      setTurnError(err.response?.data?.detail || 'Failed to submit voice answer.');
      setCandidateSpeech(speechText);
    } finally {
      setSubmittingTurn(false);
    }
  };

  // Handle Ctrl+Enter / Cmd+Enter submit in textarea
  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmitTurn();
    }
  };

  // Conclude interview session and evaluate
  const handleConfirmCompleteInterview = async () => {
    if (!session || completing) return;
    speechSynthesisService.stop();
    speechRecognitionService.stop();
    setIsListening(false);
    setIsSpeaking(false);
    setIsPaused(false);
    setConfirmEndOpen(false);
    setTurnError(null);

    setCompleting(true);
    try {
      const res = await voiceApi.complete(session.id);
      setSession(res.data);
      if (res.data.evaluation_summary) {
        setEvaluation(res.data.evaluation_summary);
      }
      setSessionCompleted(true);
      loadHistory();
    } catch (err: any) {
      console.error(err);
      setTurnError(err.response?.data?.detail || 'Failed to conclude interview session. Please try again.');
    } finally {
      setCompleting(false);
    }
  };

  const handleExitWithoutEvaluating = () => {
    speechSynthesisService.stop();
    speechRecognitionService.abort();
    setIsListening(false);
    setIsSpeaking(false);
    setIsPaused(false);
    setConfirmEndOpen(false);
    setInSession(false);
    setSession(null);
    loadHistory();
  };

  const handleViewPastEvaluation = (past: VoiceInterview) => {
    if (!past.evaluation_summary) return;
    setSession(past);
    setRole(past.job_role);
    setCompany(past.target_company || '');
    setCategory(past.interview_category as InterviewType);
    setDifficulty(past.difficulty as DifficultyLevel);
    setEvaluation(past.evaluation_summary);
    setSessionCompleted(true);
    setInSession(true);
  };

  const candidateAnswerCount = session?.transcripts.filter((t) => t.speaker === 'candidate').length || 0;

  // 1. Post-Interview Evaluation View
  if (sessionCompleted && evaluation) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-16">
        <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-6">
              <ScoreGauge score={evaluation.overall_score} size="lg" label="Voice Mock Score" />
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Interview Evaluation Complete
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {role} {company ? `@ ${company}` : ''}
                </h2>
                <p className="text-xs text-slate-500">
                  {category} Round • {difficulty} Tier • {session?.transcripts.length || 0} dialogue turns evaluated
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigate('roadmap', { target_role: role })}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate Roadmap from this Session</span>
            </button>
          </div>

          {/* 6 Core Competencies Breakdown */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Performance by Core Competencies (Out of 10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Technical Correctness', val: evaluation.criteria_scores?.technical_correctness ?? 0 },
                { label: 'Relevance', val: evaluation.criteria_scores?.relevance ?? 0 },
                { label: 'Verbal Clarity', val: evaluation.criteria_scores?.clarity ?? 0 },
                { label: 'Communication Flow', val: evaluation.criteria_scores?.communication ?? 0 },
                { label: 'Answer Structure (STAR)', val: evaluation.criteria_scores?.answer_structure ?? 0 },
                { label: 'Problem-Solving Approach', val: evaluation.criteria_scores?.problem_solving ?? 0 },
              ].map((c, i) => (
                <div key={i} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-center space-y-1">
                  <span className="text-[11px] text-slate-500 block truncate font-medium">{c.label}</span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">{Number(c.val).toFixed(1)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Demonstrated Strengths
              </h4>
              <ul className="text-xs text-emerald-950 dark:text-emerald-200 space-y-2 list-disc list-inside">
                {(evaluation.strengths || []).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-3xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Areas for Improvement
              </h4>
              <ul className="text-xs text-rose-950 dark:text-rose-200 space-y-2 list-disc list-inside">
                {(evaluation.weaknesses || []).map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Actionable Tips */}
          <div className="p-5 rounded-3xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-indigo-600" />
              Actionable Coaching Tips
            </h4>
            <ul className="text-xs text-indigo-950 dark:text-indigo-200 space-y-1.5 list-disc list-inside">
              {(evaluation.actionable_tips || []).map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>

          {/* Sample Improved Responses */}
          {evaluation.sample_improvements && evaluation.sample_improvements.length > 0 && (
            <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                Sample Improved Interview Responses
              </h4>
              <div className="space-y-3">
                {evaluation.sample_improvements.map((item, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                      {item.topic}
                    </span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.model_response}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => {
                setInSession(false);
                setSessionCompleted(false);
                setEvaluation(null);
              }}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Start New Mock Session
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Setup Screen (when not in session)
  if (!inSession) {
    return (
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in pb-16">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Volume2 className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Voice-Based AI Mock Interview Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browser-native interactive voice interviewer with speech recognition, dynamic follow-ups, and verbal evaluation.
          </p>
        </div>

        {/* Browser capability banner */}
        {!recognitionSupported && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
            <div>
              <strong>Web Speech Recognition Notice:</strong> Your browser does not natively support continuous speech recognition. You can still conduct the voice interview with audio speech synthesis and text-based responses, or open this application in Google Chrome / Microsoft Edge for full speech-to-text.
            </div>
          </div>
        )}

        <form onSubmit={handleStartInterview} className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Target Job Role
                </label>
                <input
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer, SRE..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Target Company (Optional)
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Google, Microsoft, Meta..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Interview Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as InterviewType)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c} Round</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Easy">Easy (Foundational)</option>
                  <option value="Medium">Medium (Standard)</option>
                  <option value="Hard">Hard (Senior / Staff)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Interview Language
                </label>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>{lang.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Target Duration
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>{d} Minutes</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Audio & Privacy Disclaimer */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 text-[11px] text-slate-500 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Info className="w-3.5 h-3.5 text-indigo-500" />
                <span>Speech Architecture & Privacy Note:</span>
              </div>
              <p>
                Speech recognition and text-to-speech use standard browser Web Speech APIs. Reasoning, evaluation, and question generation run locally via Ollama. You can pause dictation, edit your transcript anytime, or type directly if preferred.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-400">
              Interactive 1-on-1 voice interview simulation.
            </span>
            <button
              type="submit"
              disabled={starting}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition flex items-center gap-2 disabled:opacity-50"
            >
              {starting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting AI Interviewer...</span>
                </>
              ) : (
                <>
                  <span>Begin Voice Mock Interview</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {startError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
              {startError}
            </div>
          )}
        </form>

        {/* Recent Past Sessions */}
        {!loadingHistory && pastSessions.filter((s) => s.is_completed && s.evaluation_summary).length > 0 && (
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <History className="w-4 h-4 text-indigo-500" />
              <span>Recent Voice Mock Evaluations</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pastSessions
                .filter((s) => s.is_completed && s.evaluation_summary)
                .slice(0, 5)
                .map((past) => (
                  <div key={past.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {past.job_role} {past.target_company ? `@ ${past.target_company}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        {past.interview_category} • {past.difficulty} • {new Date(past.started_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-xs font-bold">
                        {(past.overall_score ?? 0).toFixed(1)}/10
                      </span>
                      <button
                        onClick={() => handleViewPastEvaluation(past)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        View Report
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. Active Voice Mock Studio View
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Top Status & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="primary">{category} Interview</Badge>
          <Badge variant={difficulty === 'Easy' ? 'success' : difficulty === 'Medium' ? 'warning' : 'error'}>
            {difficulty}
          </Badge>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Role: <strong>{role}</strong>
          </span>
          <span className="text-xs text-slate-400">
            (Question {questionIndex})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Elapsed Timer */}
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            <span>{formatElapsed(elapsedSeconds)} / {duration}:00</span>
          </span>

          {/* Language indicator */}
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {LANGUAGES.find((l) => l.code === selectedLanguage)?.name.split(' ')[0]}
          </span>

          <button
            onClick={() => setConfirmEndOpen((prev) => !prev)}
            disabled={completing || submittingTurn}
            className="px-3.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100 transition disabled:opacity-50"
          >
            {completing ? 'Evaluating...' : 'End & Evaluate'}
          </button>
        </div>
      </div>

      {/* Inline End Confirmation Panel (replaces jarring window.confirm) */}
      {confirmEndOpen && (
        <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/90 dark:bg-amber-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in">
          <div className="space-y-0.5 text-xs">
            <p className="font-bold text-amber-900 dark:text-amber-200">
              {candidateAnswerCount === 0
                ? 'You have not submitted any answers yet.'
                : `Ready to conclude after ${candidateAnswerCount} answer${candidateAnswerCount === 1 ? '' : 's'}?`}
            </p>
            <p className="text-amber-800/80 dark:text-amber-300/80">
              {candidateAnswerCount === 0
                ? 'Exit back to setup or answer the first question before generating an evaluation.'
                : 'Your full transcript will be scored across 6 interview competencies.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setConfirmEndOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              Keep Practicing
            </button>
            <button
              onClick={handleExitWithoutEvaluating}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Exit Without Report
            </button>
            {candidateAnswerCount > 0 && (
              <button
                onClick={handleConfirmCompleteInterview}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
              >
                Finish & View Evaluation
              </button>
            )}
          </div>
        </div>
      )}

      {/* AI Interviewer Avatar & Speaking Display */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-center space-y-5">
        <div className="relative inline-flex items-center justify-center">
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
              isSpeaking && !isPaused
                ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-500/30 scale-105'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            <Bot className="w-10 h-10" />
          </div>

          {isSpeaking && !isPaused && (
            <span className="absolute -inset-2 rounded-full border-2 border-indigo-500/50 animate-ping"></span>
          )}
        </div>

        <div className="max-w-2xl mx-auto space-y-2">
          <div className="flex items-center justify-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {isSpeaking ? (isPaused ? 'Speech Paused' : 'AI Interviewer Speaking...') : 'AI Question'}
            </span>
            {isFollowup && (
              <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-bold uppercase">
                Follow-up Probe
              </span>
            )}
          </div>
          <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
            "{currentQuestion}"
          </p>
          {lastTurnFeedback && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-1">
              Interviewer Note: {lastTurnFeedback}
            </p>
          )}
        </div>

        {/* Playback Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            onClick={() => speakText(currentQuestion)}
            disabled={!synthesisSupported}
            title="Replay Question"
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          {isSpeaking && (
            <>
              <button
                onClick={handleTogglePauseSpeaking}
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300 text-xs font-semibold transition flex items-center gap-1.5"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                onClick={handleStopSpeaking}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-semibold transition flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            </>
          )}

          <button
            onClick={() => setShowAudioSettings((s) => !s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
              showAudioSettings
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Voice Settings</span>
          </button>

          <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer ml-2">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span>Auto-speak</span>
          </label>
        </div>

        {/* Expandable Voice, Rate & Pitch Controls */}
        {showAudioSettings && (
          <div className="max-w-xl mx-auto p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-left grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5" />
                <span>Browser Voice ({voices.length} available)</span>
              </label>
              <select
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
              >
                {voices.length === 0 && <option value="">Default Browser Voice</option>}
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Speed: {speechRate.toFixed(1)}x
              </label>
              <input
                type="range"
                min="0.8"
                max="1.4"
                step="0.1"
                value={speechRate}
                onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Pitch: {speechPitch.toFixed(1)}
              </label>
              <input
                type="range"
                min="0.8"
                max="1.2"
                step="0.1"
                value={speechPitch}
                onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => speakText('Hello, this is a voice preview at your selected speed and pitch.')}
                className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition"
              >
                Test Voice
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Candidate Voice Input & Transcription Area */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Your Verbal Answer
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {isListening ? (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                Listening to microphone...
              </span>
            ) : (
              'Click microphone to speak, or type answer below'
            )}
          </span>
        </div>

        {/* Big Mic Button & Visualizer */}
        {recognitionSupported && (
          <div className="flex flex-col items-center justify-center py-2">
            <button
              type="button"
              onClick={toggleListening}
              disabled={submittingTurn || completing}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${
                isListening
                  ? 'bg-rose-600 text-white shadow-xl shadow-rose-500/40 animate-pulse'
                  : 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
              }`}
            >
              {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-2">
              {isListening
                ? 'Click to Stop Dictation (your words stay saved)'
                : candidateSpeech.trim()
                ? 'Click to Continue Speaking (appends to answer)'
                : 'Click to Speak Answer'}
            </span>
          </div>
        )}

        {/* Editable Transcription Textarea */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[11px] font-bold uppercase text-slate-400">
              Transcribed Text (Editable anytime • Ctrl+Enter to submit)
            </label>
            {candidateSpeech.length > 0 && !submittingTurn && (
              <button
                type="button"
                onClick={() => {
                  if (isListening) {
                    speechRecognitionService.stop();
                    setIsListening(false);
                  }
                  setCandidateSpeech('');
                  baseSpeechRef.current = '';
                  answerTextareaRef.current?.focus();
                }}
                className="text-[11px] text-slate-400 hover:text-rose-500 flex items-center gap-1 transition"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
          <textarea
            ref={answerTextareaRef}
            rows={5}
            value={candidateSpeech}
            disabled={submittingTurn || completing}
            onChange={(e) => handleManualTextChange(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder={
              isListening
                ? 'Listening... Speak naturally; your words appear here and stay preserved across pauses.'
                : 'Click the microphone above to speak, or type/edit your response here...'
            }
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-sm font-sans text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed disabled:opacity-60"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-400">
            {candidateSpeech.split(/\s+/).filter(Boolean).length} words
          </span>

          <button
            type="button"
            onClick={handleSubmitTurn}
            disabled={submittingTurn || completing || !candidateSpeech.trim()}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-2 disabled:opacity-50"
          >
            {submittingTurn ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Interviewer Evaluating...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Submit Answer</span>
              </>
            )}
          </button>
        </div>

        {turnError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span>{turnError}</span>
            <button onClick={() => setTurnError(null)} className="text-rose-500 hover:text-rose-700">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Full Conversation History Transcript */}
      {session && session.transcripts.length > 0 && (
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Interview Conversation Transcript
            </h4>
            <span className="text-xs text-slate-400">{session.transcripts.length} exchanges</span>
          </div>

          <div ref={transcriptContainerRef} className="space-y-3 max-h-72 overflow-y-auto pr-2">
            {session.transcripts.map((t, idx) => {
              const isAi = t.speaker === 'interviewer';
              return (
                <div
                  key={idx}
                  className={`flex gap-3 text-xs leading-relaxed ${isAi ? 'justify-start' : 'justify-end'}`}
                >
                  {isAi && (
                    <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`p-3.5 rounded-2xl max-w-lg ${
                      isAi
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                        : 'bg-indigo-600 text-white'
                    }`}
                  >
                    <p>{t.message}</p>
                    <span className={`text-[10px] block mt-1 ${isAi ? 'text-slate-400' : 'text-indigo-200'}`}>
                      {isAi ? 'Interviewer' : 'You'} • {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {!isAi && (
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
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
