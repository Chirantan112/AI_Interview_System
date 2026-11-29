import React, { useState, useEffect } from 'react';
import { notesApi } from '../services/api';
import { Note } from '../types';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  FileText,
  Plus,
  Search,
  Pin,
  Star,
  Trash2,
  Sparkles,
  Edit3,
  Save,
  Tag,
  Folder,
  Loader2,
  Check,
  Brain,
  ListOrdered,
  FileQuestion,
  HelpCircle,
  Copy
} from 'lucide-react';

interface NotesPageProps {
  onNavigate: (page: string) => void;
}

const CATEGORIES = [
  'All',
  'Python',
  'Java',
  'Data Structures',
  'Algorithms',
  'DBMS',
  'Operating Systems',
  'Computer Networks',
  'System Design',
  'HR Preparation',
  'General Interview Tips',
];

export const NotesPage: React.FC<NotesPageProps> = ({ onNavigate }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  // Filter & Search
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFavorites, setFilterFavorites] = useState(false);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState('General Interview Tips');
  const [editTags, setEditTags] = useState('');
  const [saving, setSaving] = useState(false);

  // AI Modal States
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateTopic, setGenerateTopic] = useState('');
  const [generateCategory, setGenerateCategory] = useState('System Design');
  const [generateDepth, setGenerateDepth] = useState('comprehensive');
  const [generating, setGenerating] = useState(false);

  // AI Action Modal
  const [aiActionResult, setAiActionResult] = useState<{ title: string; content: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadNotes();
  }, [selectedCategory, filterFavorites]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const res = await notesApi.getAll({
        category: selectedCategory === 'All' ? undefined : selectedCategory,
        is_favorite: filterFavorites ? true : undefined,
      });
      setNotes(res.data);
      if (res.data.length > 0 && !selectedNote) {
        setSelectedNote(res.data[0]);
      } else if (res.data.length === 0) {
        setSelectedNote(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectNote = (n: Note) => {
    setSelectedNote(n);
    setIsEditing(false);
  };

  const handleCreateNew = () => {
    setSelectedNote(null);
    setEditTitle('Untitled Note');
    setEditContent('');
    setEditCategory('General Interview Tips');
    setEditTags('');
    setIsEditing(true);
  };

  const handleStartEdit = () => {
    if (!selectedNote) return;
    setEditTitle(selectedNote.title);
    setEditContent(selectedNote.content);
    setEditCategory(selectedNote.category);
    setEditTags(selectedNote.tags);
    setIsEditing(true);
  };

  const handleSaveNote = async () => {
    if (!editTitle.trim()) {
      alert('Please enter a note title.');
      return;
    }
    setSaving(true);
    try {
      if (selectedNote) {
        const res = await notesApi.update(selectedNote.id, {
          title: editTitle,
          content: editContent,
          category: editCategory,
          tags: editTags,
        });
        setSelectedNote(res.data);
      } else {
        const res = await notesApi.create({
          title: editTitle,
          content: editContent,
          category: editCategory,
          tags: editTags,
        });
        setSelectedNote(res.data);
      }
      setIsEditing(false);
      await loadNotes();
    } catch (err) {
      console.error(err);
      alert('Failed to save note.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      await notesApi.delete(id);
      setSelectedNote(null);
      setIsEditing(false);
      await loadNotes();
    } catch (err) {
      console.error(err);
      alert('Could not delete note.');
    }
  };

  const handleTogglePin = async (n: Note, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await notesApi.update(n.id, { is_pinned: !n.is_pinned });
      if (selectedNote?.id === n.id) setSelectedNote(res.data);
      await loadNotes();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFavorite = async (n: Note, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await notesApi.update(n.id, { is_favorite: !n.is_favorite });
      if (selectedNote?.id === n.id) setSelectedNote(res.data);
      await loadNotes();
    } catch (err) {
      console.error(err);
    }
  };

  // AI Generation from topic
  const handleGenerateNoteAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!generateTopic.trim()) return;
    setGenerating(true);
    try {
      const res = await notesApi.generateAI({
        topic: generateTopic,
        category: generateCategory,
        depth: generateDepth,
      });
      setShowGenerateModal(false);
      setGenerateTopic('');
      await loadNotes();
      setSelectedNote(res.data);
      setIsEditing(false);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to generate note via Ollama.');
    } finally {
      setGenerating(false);
    }
  };

  // AI Helper Actions on Current Note
  const handleRunAiAction = async (action: string, label: string) => {
    if (!selectedNote || !selectedNote.content) return;
    setActionLoading(true);
    try {
      const res = await notesApi.performActionAI({
        action: action,
        content: selectedNote.content,
        context: `Note Title: ${selectedNote.title}, Category: ${selectedNote.category}`
      });
      setAiActionResult({
        title: `${label} — ${selectedNote.title}`,
        content: res.data.result,
      });
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'AI note operation failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredNotes = notes.filter(n => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4 animate-fade-in">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            AI Study Notes
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Notion-inspired knowledge base with automated summaries, flash concepts, and revision cards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowGenerateModal(true)}
            className="px-3.5 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-semibold text-xs hover:bg-purple-100 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Generate Notes</span>
          </button>

          <button
            onClick={handleCreateNew}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Main Two-Pane Layout */}
      <div className="flex-1 flex border border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        {/* Left Sidebar: Categories & Note List */}
        <div className="w-80 flex-shrink-0 border-r border-slate-200 dark:border-slate-800 flex flex-col bg-slate-50/50 dark:bg-slate-950/30">
          {/* Search & Favorites */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search notes or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Category Select Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
              {CATEGORIES.slice(0, 6).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2 py-0.5 rounded-md text-[11px] whitespace-nowrap transition ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 border border-slate-200/60 dark:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Notes List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-2 space-y-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                <span>Loading notes...</span>
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No notes found. Create or generate one!
              </div>
            ) : (
              filteredNotes.map((n) => {
                const isSelected = selectedNote?.id === n.id;
                return (
                  <div
                    key={n.id}
                    onClick={() => handleSelectNote(n)}
                    className={`p-3 rounded-2xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700'
                        : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                        {n.title}
                      </h4>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {n.is_pinned && <Pin className="w-3 h-3 text-indigo-500 fill-indigo-500" />}
                        {n.is_favorite && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {n.content.replace(/[#*`_]/g, '') || 'Empty note'}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <Badge variant="neutral" size="sm">{n.category}</Badge>
                      <span>{new Date(n.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: View / Notion Editor */}
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
          {isEditing ? (
            /* Editing Mode */
            <div className="flex-1 flex flex-col p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {selectedNote ? 'Edit Study Note' : 'Create New Note'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveNote}
                    disabled={saving}
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Save Note</span>
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder="Note Title..."
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="text-xl font-extrabold text-slate-900 dark:text-white bg-transparent border-none focus:outline-none placeholder-slate-400"
              />

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {CATEGORIES.filter(c => c !== 'All').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <input
                  type="text"
                  placeholder="Tags (comma-separated)..."
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 flex-1 min-w-[200px]"
                />
              </div>

              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={16}
                placeholder="Write your study notes in Markdown format (use ## headings, bullet points, code blocks)..."
                className="flex-1 w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed resize-none"
              />
            </div>
          ) : selectedNote ? (
            /* View Mode */
            <div className="flex-1 flex flex-col p-6 sm:p-8 space-y-6 overflow-y-auto">
              {/* Note Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Badge variant="purple">{selectedNote.category}</Badge>
                  {selectedNote.tags && (
                    <span className="text-[11px] text-slate-400 font-medium">
                      Tags: {selectedNote.tags}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => handleTogglePin(selectedNote, e)}
                    title={selectedNote.is_pinned ? 'Unpin Note' : 'Pin Note'}
                    className={`p-1.5 rounded-lg border text-xs transition ${
                      selectedNote.is_pinned
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={(e) => handleToggleFavorite(selectedNote, e)}
                    title={selectedNote.is_favorite ? 'Remove Favorite' : 'Mark Favorite'}
                    className={`p-1.5 rounded-lg border text-xs transition ${
                      selectedNote.is_favorite
                        ? 'border-amber-300 bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={handleStartEdit}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    onClick={() => handleDelete(selectedNote.id)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Title & Metadata */}
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {selectedNote.title}
                </h2>
                <div className="text-xs text-slate-400 mt-1">
                  Last updated {new Date(selectedNote.updated_at).toLocaleDateString()}
                </div>
              </div>

              {/* AI Quick Enhancement Bar */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5 mr-2">
                  <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                  AI Tools:
                </span>

                <button
                  onClick={() => handleRunAiAction('summarize', 'Executive Summary')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-purple-400 transition"
                >
                  Summarize
                </button>
                <button
                  onClick={() => handleRunAiAction('explain', 'Intuitive Explanation')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-purple-400 transition"
                >
                  Explain Concepts
                </button>
                <button
                  onClick={() => handleRunAiAction('bullet_points', 'Bullet Key Takeaways')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-purple-400 transition"
                >
                  Convert to Bullets
                </button>
                <button
                  onClick={() => handleRunAiAction('generate_questions', 'Interview Questions from Note')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-purple-400 transition"
                >
                  Generate 5 Interview Qs
                </button>
                <button
                  onClick={() => handleRunAiAction('revision_summary', 'Revision Cheat Sheet')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-purple-400 transition"
                >
                  Revision Cheat Sheet
                </button>
              </div>

              {/* Note Content (Markdown Render) */}
              <div className="prose dark:prose-invert max-w-none text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans whitespace-pre-line">
                {selectedNote.content}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <FileText className="w-12 h-12 stroke-[1.2] text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm font-semibold">Select a note or create a new one</p>
              <p className="text-xs text-slate-400 mt-1">Organize interview prep notes with smart AI enhancements.</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Generate Notes Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="AI Study Notes Generator"
        description="Provide a core technical or behavioral topic and Ollama will craft comprehensive study notes."
      >
        <form onSubmit={handleGenerateNoteAI} className="space-y-4 mt-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
              Topic or Concept Name
            </label>
            <input
              type="text"
              required
              value={generateTopic}
              onChange={(e) => setGenerateTopic(e.target.value)}
              placeholder="e.g. Distributed Caching Strategies, React Fiber & Diffing, CAP Theorem..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                value={generateCategory}
                onChange={(e) => setGenerateCategory(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CATEGORIES.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                Format Depth
              </label>
              <select
                value={generateDepth}
                onChange={(e) => setGenerateDepth(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="comprehensive">Comprehensive Deep-Dive</option>
                <option value="brief">Brief Rapid Review</option>
                <option value="cheat-sheet">Interview Cheat Sheet</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowGenerateModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md"
            >
              {generating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Notes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* AI Action Result Modal */}
      <Modal
        isOpen={Boolean(aiActionResult)}
        onClose={() => setAiActionResult(null)}
        title={aiActionResult?.title || 'AI Enhancement'}
        maxWidth="xl"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 max-h-[60vh] overflow-y-auto text-xs sm:text-sm font-mono whitespace-pre-line leading-relaxed">
            {aiActionResult?.content}
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                if (aiActionResult) {
                  navigator.clipboard.writeText(aiActionResult.content);
                  alert('Copied to clipboard!');
                }
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Content</span>
            </button>
            <button
              onClick={() => setAiActionResult(null)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
