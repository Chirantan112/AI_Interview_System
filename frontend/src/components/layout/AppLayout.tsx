import React, { useState } from 'react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Menu, X } from 'lucide-react';

interface AppLayoutProps {
  currentPage: string;
  onNavigate: (page: string, state?: any) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentPage,
  onNavigate,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileNavigate = (page: string) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'dsa', label: 'Company DSA Bank (FAANG)' },
    { id: 'resume', label: 'Resume & ATS (New)' },
    { id: 'voice', label: 'Voice Mock Interview' },
    { id: 'practice', label: 'Interview Practice' },
    { id: 'roadmap', label: 'Preparation Roadmap' },
    { id: 'generator', label: 'Question Generator' },
    { id: 'bank', label: 'Question Bank' },
    { id: 'notes', label: 'AI Study Notes' },
    { id: 'progress', label: 'Progress & Analytics' },
    { id: 'role', label: 'Job Role & Level' },
    { id: 'settings', label: 'Settings & AI Model' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Navbar onNavigate={onNavigate} currentPage={currentPage} />

      {/* Mobile drawer toggle */}
      <div className="md:hidden flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Navigation
        </span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleMobileNavigate(item.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                currentPage === item.id
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
