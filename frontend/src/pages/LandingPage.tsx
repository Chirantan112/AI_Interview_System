import React from 'react';
import {
  Sparkles,
  ArrowRight,
  Target,
  Brain,
  FileText,
  BarChart3,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Terminal,
  Cpu,
  Layers,
  Building2,
  FileCheck,
  Volume2
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';

interface LandingPageProps {
  onNavigate: (page: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      <Navbar onNavigate={onNavigate} currentPage="landing" />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="absolute inset-0 -z-10 flex items-center justify-center">
          <div className="w-[500px] h-[500px] bg-gradient-to-tr from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Pro Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-8 animate-fade-in">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Gen AI Interview Coaching</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15] mb-6">
            Prepare Smarter.{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-purple-400 dark:to-indigo-300">
              Interview Better.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
            Prepare end to end with company-wise DSA practice, voice-based mock interviews, resume ATS analysis, tailored interview questions, AI feedback, and organized study notes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => onNavigate('register')}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-500/25 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 group"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('features');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl border border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold transition shadow-sm"
            >
              Explore Features
            </button>
          </div>

          {/* Quick Credibility Tags */}
          <div className="mt-12 pt-8 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Local Ollama LLM Inference
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Zero Cloud Privacy Leaks
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> 12+ Predefined Engineering Roles
            </span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-white dark:bg-slate-900/50 border-y border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs uppercase tracking-wider font-bold text-indigo-600 dark:text-indigo-400 mb-2">
              End-to-End Preparation Platform
            </h2>
            <h3 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Engineered for High-Stakes Technical & Behavioral Rounds
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Brain,
                title: 'AI Question Generator',
                desc: 'Generate targeted technical, scenario-based, and HR questions dynamically tailored to your exact seniority, role, and focus topic.',
              },
              {
                icon: Terminal,
                title: 'Interactive Practice Mode',
                desc: 'Simulate realistic interview rounds one question at a time with instant objective AI scoring across accuracy, clarity, and completeness.',
              },
              {
                icon: FileText,
                title: 'Notion-Style Study Notes',
                desc: 'Organize high-yield interview concepts, auto-summarize tricky algorithms, generate flash revision cards, and pin critical notes.',
              },
              {
                icon: BarChart3,
                title: 'Data-Driven Progress',
                desc: 'Accurate database analytics track your score trajectory, uncover weak topics, and deliver tailored action plans without fake metrics.',
              },
              {
                icon: Target,
                title: 'Role-Specific Customization',
                desc: 'From Full Stack, Python, and DevOps to ML Engineering and HR, adapt difficulty from Beginner to Advanced with one click.',
              },
              {
                icon: ShieldCheck,
                title: 'Private & Local First',
                desc: 'Powered by your configured local Ollama model, keeping interview evaluation on your own machine.',
              },
              {
                icon: Volume2,
                title: 'Voice AI Mock Interview',
                desc: 'Practice spoken interviews with conversational follow-up questions, speech playback, and a detailed competency review.',
              },
              {
                icon: FileCheck,
                title: 'Resume ATS Analyzer',
                desc: 'Compare your PDF or DOCX resume with a target job description, inspect matched and missing keywords, and improve experience bullets.',
              },
              {
                icon: Building2,
                title: 'Company-Wise DSA Practice',
                desc: 'Explore interview-style coding questions by company, topic, and difficulty while tracking your solved and bookmarked problems.',
              },
            ].map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={i}
                  className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 hover:border-indigo-500/50 transition-all hover:shadow-md group"
                >
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h4 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                    {f.title}
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs uppercase tracking-wider font-bold text-indigo-600 dark:text-indigo-400 mb-2">
              Simple 4-Step Process
            </h2>
            <h3 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              How InterviewPrep AI Works
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              {
                step: '01',
                title: 'Pick Your Role',
                desc: 'Choose your desired job role, experience level, and preferred interview type.',
              },
              {
                step: '02',
                title: 'Generate Questions',
                desc: 'AI synthesizes relevant questions testing real-world engineering concepts.',
              },
              {
                step: '03',
                title: 'Practice & Evaluate',
                desc: 'Draft your answer and receive granular scoring out of 10 with model solutions.',
              },
              {
                step: '04',
                title: 'Revise & Master',
                desc: 'Save auto-generated study notes and track weaknesses until you are job-ready.',
              },
            ].map((step, i) => (
              <div key={i} className="relative p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-3xl font-black text-indigo-600/30 dark:text-indigo-400/20 block mb-3 font-mono">
                  {step.step}
                </span>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                  {step.title}
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-10 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              InterviewPrep AI
            </span>
            <span>— The Modern AI Interview Preparation Architecture</span>
          </div>
          <div>
            Built with React, FastAPI, SQLAlchemy & Ollama.
          </div>
        </div>
      </footer>
    </div>
  );
};
