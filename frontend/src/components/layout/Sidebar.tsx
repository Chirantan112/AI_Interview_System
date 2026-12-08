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
  Building2,
  ChevronRight,
} from 'lucide-react';
import { systemApi } from '../../services/api';
import { OllamaStatus } from '../../types';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

type NavigationItem = { id: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string };

const navigationGroups: { label: string; items: NavigationItem[] }[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'roadmap', label: 'Preparation roadmap', icon: Map, badge: 'AI' },
      { id: 'progress', label: 'Progress & analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Interview practice',
    items: [
      { id: 'practice', label: 'Mock interview', icon: PlaySquare },
      { id: 'voice', label: 'Voice interviewer', icon: Volume2, badge: 'Live' },
      { id: 'generator', label: 'Question generator', icon: Sparkles },
      { id: 'bank', label: 'Interview question bank', icon: BookOpen },
    ],
  },
  {
    label: 'Career toolkit',
    items: [
      { id: 'resume', label: 'Resume & ATS analyzer', icon: FileCheck, badge: 'ATS' },
      { id: 'dsa', label: 'Company DSA practice', icon: Building2, badge: 'DSA' },
      { id: 'notes', label: 'AI study notes', icon: FileText },
    ],
  },
  {
    label: 'Preferences',
    items: [
      { id: 'role', label: 'Job role & level', icon: Briefcase },
      { id: 'settings', label: 'Settings & AI model', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);

  useEffect(() => {
    let active = true;
    systemApi.getStatus()
      .then((res) => {
        if (active) setOllamaStatus(res.data);
      })
      .catch(() => {
        if (active) {
          setOllamaStatus({
            is_connected: false,
            base_url: '',
            active_model: 'Configured local model',
            available_models: [],
          });
        }
      });
    return () => { active = false; };
  }, []);

  return (
    <aside className="hidden md:flex w-[17rem] flex-shrink-0 flex-col border-r border-slate-200/80 bg-white/90 dark:border-slate-800/80 dark:bg-slate-950/90 min-h-[calc(100vh-4rem)] sticky top-16 self-start">
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <div className="mb-5 flex items-center justify-between px-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">Your workspace</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Everything in one place</p>
          </div>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">AI LAB</span>
        </div>

        <nav aria-label="Main navigation" className="space-y-5">
          {navigationGroups.map((group) => (
            <section key={group.label}>
              <h2 className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                {group.label}
              </h2>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => onNavigate(item.id)}
                      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        active
                          ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/20'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className={`h-[17px] w-[17px] flex-shrink-0 transition-colors ${
                        active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                      }`} />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                          active
                            ? 'bg-white/80 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-200'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                      {active && <ChevronRight className="h-3.5 w-3.5 text-indigo-500" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>
      </div>

      <div className="m-3 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-white p-3.5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Cpu className="h-3.5 w-3.5" />
            </span>
            Local AI engine
          </div>
          <span className={`h-2 w-2 rounded-full ${ollamaStatus?.is_connected ? 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.12)]' : 'bg-amber-500'}`} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] text-slate-500 dark:text-slate-400">
            {ollamaStatus?.active_model || 'Checking model…'}
          </span>
          <span className={`flex-shrink-0 text-[10px] font-semibold ${ollamaStatus?.is_connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {ollamaStatus ? (ollamaStatus.is_connected ? 'Connected' : 'Offline') : 'Checking'}
          </span>
        </div>
      </div>
    </aside>
  );
};
