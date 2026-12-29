import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Edit3,
  Eye,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { useToast } from '@/src/contexts/ToastContext';
import { apiRequest } from '@/src/lib/api';
import type { Difficulty, Note, Question, QuestionType } from '@/src/types';

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function NotesPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  // Create / Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formTopic, setFormTopic] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // View Note Modal
  const [viewingNote, setViewingNote] = useState<Note | null>(null);
  const [viewingQuestions, setViewingQuestions] = useState<Question[]>([]);
  const [loadingView, setLoadingView] = useState(false);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);

  // AI Generator Modal
  const [aiNote, setAiNote] = useState<Note | null>(null);
  const [aiCount, setAiCount] = useState(5);
  const [aiType, setAiType] = useState<QuestionType | 'mixed'>('mcq');
  const [aiDifficulty, setAiDifficulty] = useState<Difficulty>('medium');
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiWarning, setAiWarning] = useState('');
  const [aiResult, setAiResult] = useState<Question[]>([]);
  const [aiSource, setAiSource] = useState<'gemini' | 'fallback' | null>(null);
  const [startingQuiz, setStartingQuiz] = useState(false);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (subjectFilter) params.set('subject', subjectFilter);
      if (topicFilter) params.set('topic', topicFilter);
      const res = await apiRequest<{
        notes: Note[];
        subjects: string[];
        topics: string[];
      }>(`/api/notes?${params.toString()}`);
      setNotes(res.notes);
      setSubjects(res.subjects);
      setTopics(res.topics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notes.');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, topicFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadNotes();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadNotes]);

  const liveWordCount = useMemo(() => countWords(formContent), [formContent]);

  const openCreateModal = () => {
    setEditingNote(null);
    setFormTitle('');
    setFormSubject('');
    setFormTopic('');
    setFormContent('');
    setFormError('');
    setEditorOpen(true);
  };

  const openEditModal = (note: Note) => {
    setEditingNote(note);
    setFormTitle(note.title);
    setFormSubject(note.subject);
    setFormTopic(note.topic);
    setFormContent(note.content);
    setFormError('');
    setEditorOpen(true);
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formTitle.trim().length < 2) {
      setFormError('Please enter a note title.');
      return;
    }
    if (formSubject.trim().length < 2 || formTopic.trim().length < 2) {
      setFormError('Subject and topic are required.');
      return;
    }
    if (formContent.trim().length < 10) {
      setFormError('Please paste or write at least 10 characters of study notes.');
      return;
    }

    setSaving(true);
    try {
      if (editingNote) {
        await apiRequest(`/api/notes/${editingNote.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: formTitle.trim(),
            subject: formSubject.trim(),
            topic: formTopic.trim(),
            content: formContent.trim(),
          }),
        });
        showToast('Note updated.', 'success');
      } else {
        await apiRequest('/api/notes', {
          method: 'POST',
          body: JSON.stringify({
            title: formTitle.trim(),
            subject: formSubject.trim(),
            topic: formTopic.trim(),
            content: formContent.trim(),
          }),
        });
        showToast('Note saved permanently.', 'success');
      }
      setEditorOpen(false);
      await loadNotes();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSaving(false);
    }
  };

  const openViewModal = async (note: Note) => {
    setViewingNote(note);
    setViewingQuestions([]);
    setLoadingView(true);
    try {
      const res = await apiRequest<{ note: Note; questions: Question[] }>(
        `/api/notes/${note.id}`
      );
      setViewingNote(res.note);
      setViewingQuestions(res.questions);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load note details.', 'error');
    } finally {
      setLoadingView(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/notes/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Note deleted.', 'info');
      setDeleteTarget(null);
      if (viewingNote?.id === deleteTarget.id) setViewingNote(null);
      await loadNotes();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openAiGenerator = (note: Note) => {
    setAiNote(note);
    setAiCount(5);
    setAiType('mcq');
    setAiDifficulty('medium');
    setAiError('');
    setAiWarning('');
    setAiResult([]);
    setAiSource(null);
  };

  const handleGenerateQuestions = async () => {
    if (!aiNote) return;
    setGenerating(true);
    setAiError('');
    setAiWarning('');
    setAiResult([]);
    setAiSource(null);

    try {
      const res = await apiRequest<{
        questions: Question[];
        source: 'gemini' | 'fallback';
        warning?: string;
      }>('/api/ai/generate-questions', {
        method: 'POST',
        body: JSON.stringify({
          noteId: aiNote.id,
          count: aiCount,
          questionType: aiType,
          difficulty: aiDifficulty,
        }),
      });
      setAiResult(res.questions);
      setAiSource(res.source);
      if (res.warning) {
        setAiWarning(res.warning);
      }
      showToast(
        `Generated ${res.questions.length} question${res.questions.length === 1 ? '' : 's'}.`,
        res.source === 'gemini' ? 'success' : 'info'
      );
      await loadNotes();
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Failed to generate questions. Please retry.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleStartPracticeForNote = async (noteId: string, questionIds?: string[]) => {
    setStartingQuiz(true);
    try {
      const res = await apiRequest<{ session: { id: string } }>('/api/practice/start', {
        method: 'POST',
        body: JSON.stringify({
          noteId,
          questionIds,
          mode: 'note',
        }),
      });
      navigate(`/practice/${res.session.id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to start practice session.',
        'error'
      );
    } finally {
      setStartingQuiz(false);
    }
  };

  return (
    <AppLayout
      title="My Notes"
      breadcrumb="Dashboard / My Notes"
      actions={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Note
        </button>
      }
    >
      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes by title, subject, topic, or content..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filter by subject"
          className="px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          aria-label="Filter by topic"
          className="px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <option value="">All Topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : notes.length === 0 ? (
        <div className="rounded-2xl ws-surface p-12 text-center">
          <BookOpen className="w-8 h-8 text-cyan-500 mx-auto" />
          <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-white">
            {search || subjectFilter || topicFilter
              ? 'No matching notes found'
              : 'No study notes yet'}
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {search || subjectFilter || topicFilter
              ? 'Try clearing your search or filter selections.'
              : 'Paste lecture notes from any subject and generate personalized exam questions with Gemini AI.'}
          </p>
          {!search && !subjectFilter && !topicFilter && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create First Note
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {notes.map((note) => (
            <article
              key={note.id}
              className="p-6 rounded-2xl ws-surface flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>{note.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{note.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{note.wordCount} words</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white line-clamp-2">
                  {note.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                  {note.content}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums pt-1">
                  {note.questionCount || 0} saved question
                  {(note.questionCount || 0) === 1 ? '' : 's'}
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => openAiGenerator(note)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Questions with AI
                </button>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void openViewModal(note)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(note)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(note)}
                      aria-label={`Delete ${note.title}`}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {(note.questionCount || 0) > 0 && (
                    <button
                      type="button"
                      disabled={startingQuiz}
                      onClick={() => void handleStartPracticeForNote(note.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Practice
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Note Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                {editingNote ? 'Edit Study Note' : 'Add Study Note'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close note editor"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Note Title
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Database Normalization (1NF to BCNF)"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    placeholder="e.g., DBMS"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Topic
                  </label>
                  <input
                    type="text"
                    required
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value)}
                    placeholder="e.g., Normalization"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Notes Content
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {liveWordCount} word{liveWordCount === 1 ? '' : 's'}
                  </span>
                </div>
                <textarea
                  rows={9}
                  required
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Paste your lecture notes, definitions, formulas, or key takeaways here. Include at least 20 words for high-quality AI question generation."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingNote ? 'Save Changes' : 'Save Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Note Modal */}
      {viewingNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {viewingNote.subject} · {viewingNote.topic} · {viewingNote.wordCount} words
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {viewingNote.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingNote(null)}
                aria-label="Close note viewer"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {viewingNote.content}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = viewingNote;
                  setViewingNote(null);
                  openAiGenerator(target);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Generate Questions with AI
              </button>
              {viewingQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleStartPracticeForNote(viewingNote.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-medium text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Practice All ({viewingQuestions.length})
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
                Saved Questions ({viewingQuestions.length})
              </h3>
              {loadingView ? (
                <p className="text-sm text-slate-500">Loading questions...</p>
              ) : viewingQuestions.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No questions generated yet for this note.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {viewingQuestions.map((q, idx) => (
                    <div key={q.id} className="py-3 space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Q{idx + 1} · {q.questionType.replace('_', ' ')} · {q.difficulty}
                        {q.source === 'fallback' ? ' · Fallback Extractor' : ' · Gemini AI'}
                      </p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {q.questionText}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Question Generator Modal */}
      {aiNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                  AI Question Generator
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-white">
                  {aiNote.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {aiNote.subject} · {aiNote.topic} · {aiNote.wordCount} words
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiNote(null)}
                aria-label="Close AI generator"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Number of Questions
                </label>
                <select
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  disabled={generating}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  {[3, 5, 8, 10, 12, 15].map((n) => (
                    <option key={n} value={n}>
                      {n} questions
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Question Type
                </label>
                <select
                  value={aiType}
                  onChange={(e) => setAiType(e.target.value as QuestionType | 'mixed')}
                  disabled={generating}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="mcq">Multiple Choice</option>
                  <option value="true_false">True / False</option>
                  <option value="short_answer">Short Answer</option>
                  <option value="mixed">Mixed Format</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Difficulty
                </label>
                <select
                  value={aiDifficulty}
                  onChange={(e) => setAiDifficulty(e.target.value as Difficulty)}
                  disabled={generating}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            {aiError && (
              <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300 space-y-2">
                <p>{aiError}</p>
                <button
                  type="button"
                  onClick={handleGenerateQuestions}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Retry generation
                </button>
              </div>
            )}

            {aiWarning && (
              <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                {aiWarning}
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerateQuestions}
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating questions from your notes...' : 'Generate Questions'}
            </button>

            {aiResult.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Generated {aiResult.length} question{aiResult.length === 1 ? '' : 's'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Source:{' '}
                      {aiSource === 'fallback'
                        ? 'Fallback Note Extractor (clearly labeled)'
                        : 'Google Gemini AI (grounded in your notes)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={startingQuiz}
                    onClick={() =>
                      void handleStartPracticeForNote(
                        aiNote.id,
                        aiResult.map((q) => q.id)
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    {startingQuiz ? 'Starting...' : 'Start Practice Session'}
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-64 overflow-y-auto pr-1">
                  {aiResult.map((q, idx) => (
                    <div key={q.id} className="py-3 space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Q{idx + 1} · {q.questionType.replace('_', ' ')} · {q.difficulty}
                        {q.source === 'fallback' ? ' · Fallback' : ''}
                      </p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {q.questionText}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete study note?"
        description={`This will permanently remove "${deleteTarget?.title || ''}" along with its generated questions and related blind spot records.`}
        confirmLabel="Delete Note"
        destructive
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
