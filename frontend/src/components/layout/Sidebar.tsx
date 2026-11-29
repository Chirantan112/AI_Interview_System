import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  PlaySquare,
  Sparkles,
  BookOpen,
  FileText,
  BarChart3,
  Briefcase,
  Settings,
  Cpu,
  FileCheck,
  Volume2,
  Map,
  Building2
} from 'lucide-react';
import { systemApi } from '../../services/api';
import { OllamaStatus } from '../../types';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);

  useEffect(() => {
    systemApi.getStatus()
      .then(res => setOllamaStatus(res.data))
      .catch(() => setOllamaStatus({ is_connected: false, base_url: '', active_model: 'gemma3:latest', available_models: [] }));
  }, [currentPage]);

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'dsa', label: 'Company DSA Bank', icon: Building2, badge: 'FAANG' },
    { id: 'resume', label: 'Resume & ATS', icon: FileCheck, badge: 'New' },
    { id: 'voice', label: 'Voice Mock Interview', icon: Volume2, badge: 'Voice' },
    { id: 'practice', label: 'Interview Practice', icon: PlaySquare },
    { id: 'roadmap', label: 'Prep Roadmap', icon: Map, badge: 'AI' },
    { id: 'generator', label: 'Question Generator', icon: Sparkles },
    { id: 'bank', label: 'Question Bank', icon: BookOpen },
    { id: 'notes', label: 'AI Study Notes', icon: FileText },
    { id: 'progress', label: 'Progress & Analytics', icon: BarChart3 },
    { id: 'role', label: 'Job Role & Level', icon: Briefcase },
    { id: 'settings', label: 'Settings & AI Model', icon: Settings },
  ];

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Main Navigation
        </div>
        <nav className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold shadow-sm shadow-indigo-500/10'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-1.5 py-0.5 text-[10px] uppercase font-bold rounded-md ${
                    item.badge === 'Voice'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300'
                      : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Ollama AI Status Indicator */}
      <div className="p-4 m-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-indigo-500" />
            <span>Ollama AI Engine</span>
          </div>
          {ollamaStatus?.is_connected ? (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Online
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              Offline
            </span>
          )}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
          Model: {ollamaStatus?.active_model || 'gemma3:latest'}
        </div>
      </div>
    </aside>
  );
};
