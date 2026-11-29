import React, { useState, useEffect, useRef } from 'react';
import { voiceApi } from '../services/api';
import { speechRecognitionService } from '../services/speechRecognition';
import { speechSynthesisService } from '../services/speechSynthesis';
import { VoiceInterview, VoiceTranscript, VoiceEvaluationSummary, InterviewType, DifficultyLevel } from '../types';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Badge } from '../components/ui/Badge';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Square,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Award,
  ArrowRight,
  Clock,
  Globe,
  Settings2,
  Info,
  Loader2,
  User,
  Bot,
  HelpCircle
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

  // Active Interview Session State
  const [session, setSession] = useState<VoiceInterview | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [questionIndex, setQuestionIndex] = useState(1);
  const [candidateSpeech, setCandidateSpeech] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [submittingTurn, setSubmittingTurn] = useState(false);
  const [turnError, setTurnError] = useState<string | null>(null);

  // Voice Synthesizer Settings
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [speechPitch, setSpeechPitch] = useState(1.0);
  const [autoSpeak, setAutoSpeak] = useState(true);

  // Completed Session Evaluation State
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [evaluation, setEvaluation] = useState<VoiceEvaluationSummary | null>(null);

  // Browser support flags
  const [recognitionSupported, setRecognitionSupported] = useState(true);
  const [synthesisSupported, setSynthesisSupported] = useState(true);

  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRecognitionSupported(speechRecognitionService.isSupported());
    setSynthesisSupported(speechSynthesisService.isSupported());

    if (speechSynthesisService.isSupported()) {
      const vList = speechSynthesisService.getVoices();
      setVoices(vList);
      if (vList.length > 0) setSelectedVoice(vList[0]);
    }

    return () => {
      speechRecognitionService.abort();
      speechSynthesisService.stop();
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.transcripts, candidateSpeech]);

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
      const firstQ = res.data.transcripts.find(t => t.speaker === 'interviewer')?.message || '';
      setCurrentQuestion(firstQ);
      setQuestionIndex(1);
      setInSession(true);
      setSessionCompleted(false);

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
    speechSynthesisService.speak(text, {
      voice: selectedVoice,
      rate: speechRate,
      pitch: speechPitch,
      lang: selectedLanguage,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleStopSpeaking = () => {
    speechSynthesisService.stop();
    setIsSpeaking(false);
  };

  // Speech Recognition listener toggle
  const toggleListening = () => {
    if (isListening) {
      speechRecognitionService.stop();
      setIsListening(false);
    } else {
      // Stop speech playback when user starts talking
      speechSynthesisService.stop();
      setIsSpeaking(false);
      setTurnError(null);

      const ok = speechRecognitionService.start(
        {
          onStart: () => setIsListening(true),
          onResult: (text: string) => {
            setCandidateSpeech(text);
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

  // Submit candidate answer turn
  const handleSubmitTurn = async () => {
    if (!candidateSpeech.trim() || !session) return;

    if (isListening) {
      speechRecognitionService.stop();
      setIsListening(false);
    }

    setSubmittingTurn(true);
    setTurnError(null);

    const speechText = candidateSpeech.trim();
    setCandidateSpeech('');

    try {
      const res = await voiceApi.sendTurn(session.id, {
        candidate_speech: speechText,
        question_index: questionIndex,
      });

      // Refresh session transcripts
      const refreshed = await voiceApi.getById(session.id);
      setSession(refreshed.data);

      setCurrentQuestion(res.data.interviewer_question);
      setQuestionIndex(res.data.question_index);

      if (autoSpeak) {
        speakText(res.data.interviewer_question);
      }
    } catch (err: any) {
      console.error(err);
      setTurnError(err.response?.data?.detail || 'Failed to submit voice answer.');
      setCandidateSpeech(speechText); // restore text if error
    } finally {
      setSubmittingTurn(false);
    }
  };

  // Conclude interview session and evaluate
  const handleCompleteInterview = async () => {
    if (!session) return;
    speechSynthesisService.stop();
    speechRecognitionService.stop();

    if (!confirm('Are you ready to conclude this voice interview and view your evaluation?')) return;

    setCompleting(true);
    try {
      const res = await voiceApi.complete(session.id);
      setSession(res.data);
      if (res.data.evaluation_summary) {
        setEvaluation(res.data.evaluation_summary);
      }
      setSessionCompleted(true);
    } catch (err: any) {
      console.error(err);
      alert('Failed to conclude interview session.');
    } finally {
      setCompleting(false);
    }
  };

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
                  {category} Round • {difficulty} Tier • {session?.transcripts.length} dialogue turns evaluated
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
                { label: 'Technical Correctness', val: evaluation.criteria_scores.technical_correctness },
                { label: 'Relevance', val: evaluation.criteria_scores.relevance },
                { label: 'Verbal Clarity', val: evaluation.criteria_scores.clarity },
                { label: 'Communication Flow', val: evaluation.criteria_scores.communication },
                { label: 'Answer Structure (STAR)', val: evaluation.criteria_scores.answer_structure },
                { label: 'Problem-Solving Approach', val: evaluation.criteria_scores.problem_solving },
              ].map((c, i) => (
                <div key={i} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-center space-y-1">
                  <span className="text-[11px] text-slate-500 block truncate font-medium">{c.label}</span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">{c.val.toFixed(1)}</span>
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
                {evaluation.strengths.map((s, i) => (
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
                {evaluation.weaknesses.map((w, i) => (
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
              {evaluation.actionable_tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => {
                setInSession(false);
                setSessionCompleted(false);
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
            Browser-native interactive voice interviewer with speech recognition, dynamic difficulty, and verbal evaluation.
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                  Interview Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as InterviewType)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {CATEGORIES.map(c => (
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
                  {LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>{lang.name}</option>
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
                Speech recognition and text-to-speech are operated through standard browser Web Speech APIs. Reasoning, evaluation, and question generation are processed locally via Ollama. Note: browser Web Speech recognition processing depends on your specific browser engine.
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
      </div>
    );
  }

  // 3. Active Voice Mock Studio View
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Top Status & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="flex items-center gap-3">
          <Badge variant="primary">{category} Interview</Badge>
          <Badge variant={difficulty === 'Easy' ? 'success' : difficulty === 'Medium' ? 'warning' : 'error'}>
            {difficulty}
          </Badge>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Role: <strong>{role}</strong>
          </span>
          <span className="text-xs text-slate-400">
            (Turn {questionIndex})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Language indicator */}
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {LANGUAGES.find(l => l.code === selectedLanguage)?.name.split(' ')[0]}
          </span>

          <button
            onClick={handleCompleteInterview}
            disabled={completing}
            className="px-3.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100 transition"
          >
            {completing ? 'Concluding...' : 'End & Evaluate'}
          </button>
        </div>
      </div>

      {/* AI Interviewer Avatar & Speaking Display */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-center space-y-5">
        <div className="relative inline-flex items-center justify-center">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
            isSpeaking
              ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-500/30 scale-105'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
          }`}>
            <Bot className="w-10 h-10" />
          </div>

          {/* Pulsing soundwave rings when speaking */}
          {isSpeaking && (
            <span className="absolute -inset-2 rounded-full border-2 border-indigo-500/50 animate-ping"></span>
          )}
        </div>

        <div className="max-w-2xl mx-auto space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {isSpeaking ? 'AI Interviewer Speaking...' : 'AI Question'}
          </span>
          <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
            "{currentQuestion}"
          </p>
        </div>

        {/* Playback Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            onClick={() => speakText(currentQuestion)}
            title="Replay Question"
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          {isSpeaking && (
            <button
              onClick={handleStopSpeaking}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-semibold transition flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Speaking</span>
            </button>
          )}

          <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer ml-3">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span>Auto-speak responses</span>
          </label>
        </div>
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
              'Click microphone to record, or type answer below'
            )}
          </span>
        </div>

        {/* Big Mic Button & Visualizer */}
        <div className="flex flex-col items-center justify-center py-2">
          <button
            onClick={toggleListening}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all transform hover:scale-105 ${
              isListening
                ? 'bg-rose-600 text-white shadow-xl shadow-rose-500/40 animate-pulse'
                : 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
            }`}
          >
            {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
          </button>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-2">
            {isListening ? 'Click to Pause / Stop Speaking' : 'Click to Speak Answer'}
          </span>
        </div>

        {/* Editable Transcription Textarea */}
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
            Transcribed Text (Editable before submission)
          </label>
          <textarea
            rows={5}
            value={candidateSpeech}
            onChange={(e) => setCandidateSpeech(e.target.value)}
            placeholder={isListening ? "Listening... Your words will appear here in real-time." : "Click the microphone above to speak, or write your answer here..."}
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-sm font-sans text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-400">
            {candidateSpeech.split(/\s+/).filter(Boolean).length} words
          </span>

          <button
            onClick={handleSubmitTurn}
            disabled={submittingTurn || !candidateSpeech.trim()}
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
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
            {turnError}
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

          <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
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

                  <div className={`p-3.5 rounded-2xl max-w-lg ${
                    isAi
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      : 'bg-indigo-600 text-white'
                  }`}>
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
            <div ref={transcriptEndRef} />
          </div>
        </div>
      )}
    </div>
  );
};
