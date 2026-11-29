import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { systemApi, userApi } from '../services/api';
import { OllamaStatus } from '../types';
import { Badge } from '../components/ui/Badge';
import {
  Settings as SettingsIcon,
  User,
  Cpu,
  Sun,
  Moon,
  RefreshCw,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Save,
  Loader2,
  ExternalLink,
  Shield
} from 'lucide-react';

interface SettingsPageProps {
  onNavigate: (page: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const { user, preference, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Profile Form
  const [name, setName] = useState(user?.name || '');
  const [newPassword, setNewPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // AI Model Configuration
  const [aiStatus, setAiStatus] = useState<OllamaStatus | null>(null);
  const [modelName, setModelName] = useState('qwen3:8b');
  const [baseUrl, setBaseUrl] = useState('http://127.0.0.1:11434');
  const [aiSaving, setAiSaving] = useState(false);
  const [aiChecking, setAiChecking] = useState(false);
  const [aiMsg, setAiMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) setName(user.name);
    checkOllama();
  }, [user]);

  const checkOllama = async () => {
    try {
      setAiChecking(true);
      const res = await systemApi.getStatus();
      setAiStatus(res.data);
      setModelName(res.data.active_model);
      setBaseUrl(res.data.base_url);
    } catch (err) {
      setAiStatus({
        is_connected: false,
        base_url: baseUrl,
        active_model: modelName,
        available_models: [],
        message: 'Could not connect to Ollama daemon.'
      });
    } finally {
      setAiChecking(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await userApi.updateProfile({
        name: name.trim(),
        password: newPassword.trim() ? newPassword : undefined,
      });
      await refreshUser();
      setProfileSuccess(true);
      setNewPassword('');
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Could not update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveAIConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiSaving(true);
    setAiMsg(null);
    try {
      const res = await systemApi.updateModel({
        model: modelName.trim(),
        base_url: baseUrl.trim(),
      });
      setAiStatus(res.data);
      setAiMsg('AI Model Configuration updated successfully!');
      setTimeout(() => setAiMsg(null), 3500);
    } catch (err: any) {
      console.error(err);
      setAiMsg('Failed to apply AI configuration changes.');
    } finally {
      setAiSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
          <SettingsIcon className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
          Profile & System Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your account profile, AI inference models, and application preferences.
        </p>
      </div>

      {/* AI Model Configuration Card */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Ollama AI Engine Configuration
              </h2>
              <p className="text-xs text-slate-500">
                Local LLM settings for question generation and rubric evaluation.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={checkOllama}
            disabled={aiChecking}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${aiChecking ? 'animate-spin' : ''}`} />
            <span>Test Connection</span>
          </button>
        </div>

        {/* Live Status Pill */}
        <div className={`p-4 rounded-2xl border text-xs flex items-center justify-between ${
          aiStatus?.is_connected
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300'
            : 'bg-amber-50/70 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-900 dark:text-amber-300'
        }`}>
          <div className="flex items-center gap-2">
            {aiStatus?.is_connected ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            )}
            <span>
              {aiStatus?.message || (aiStatus?.is_connected ? 'Ollama running & connected.' : 'Ollama not detected.')}
            </span>
          </div>

          {aiStatus?.available_models && aiStatus.available_models.length > 0 && (
            <span className="font-semibold text-[11px]">
              {aiStatus.available_models.length} model(s) downloaded
            </span>
          )}
        </div>

        {aiMsg && (
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 text-xs font-semibold">
            {aiMsg}
          </div>
        )}

        <form onSubmit={handleSaveAIConfig} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                Active AI Model Name
              </label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="qwen3:8b, llama3.2, mistral..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Default: <code className="font-bold">qwen3:8b</code>. Configurable through environment.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                Ollama Server Base URL
              </label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="http://127.0.0.1:11434"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Default: <code className="font-bold">http://127.0.0.1:11434</code>
              </span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={aiSaving}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-md flex items-center gap-1.5"
            >
              {aiSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save AI Settings</span>
            </button>
          </div>
        </form>
      </div>

      {/* User Profile Card */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Account Profile
            </h2>
            <p className="text-xs text-slate-500">
              Manage your display name and credentials.
            </p>
          </div>
        </div>

        {profileSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Profile updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-500 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
              Change Password (Optional)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep existing password"
              minLength={6}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={profileSaving}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md flex items-center gap-1.5"
            >
              {profileSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Update Profile</span>
            </button>
          </div>
        </form>
      </div>

      {/* Target Role & Level Shortcut */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Target Job Role & Difficulty Preferences
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Currently configured for <strong className="text-indigo-600 dark:text-indigo-400">{preference?.job_role}</strong> ({preference?.experience_level}, {preference?.preferred_difficulty} difficulty).
          </p>
        </div>

        <button
          onClick={() => onNavigate('role')}
          className="px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-xs font-semibold transition"
        >
          Change Role & Level
        </button>
      </div>

      {/* Theme & Session Card */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
            {theme === 'dark' ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">Appearance Theme</div>
            <div className="text-xs text-slate-500">Currently using {theme} mode</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </button>

          <button
            onClick={logout}
            className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
