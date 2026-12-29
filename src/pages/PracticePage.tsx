import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertOctagon, BookOpen, Play, Shuffle } from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { useToast } from '@/src/contexts/ToastContext';
import { apiRequest } from '@/src/lib/api';
import type { Note, PracticeSession } from '@/src/types';

export function PracticePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [notes, setNotes] = useState<Note[]>([]);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [blindSpotCount, setBlindSpotCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [notesRes, historyRes, bsRes] = await Promise.all([
        apiRequest<{ notes: Note[] }>('/api/notes'),
        apiRequest<{ sessions: PracticeSession[] }>('/api/practice/history'),
        apiRequest<{ blindSpots: Array<unknown> }>('/api/blindspots'),
      ]);
      setNotes(notesRes.notes);
      setSessions(historyRes.sessions);
      setBlindSpotCount(bsRes.blindSpots.length);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to load practice options.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const startSession = async (payload: {
    key: string;
    noteId?: string;
    mode: 'note' | 'blindspots' | 'mixed';
    limit?: number;
  }) => {
    setStartingId(payload.key);
    try {
      const res = await apiRequest<{ session: { id: string } }>('/api/practice/start', {
        method: 'POST',
        body: JSON.stringify({
          noteId: payload.noteId,
          mode: payload.mode,
          limit: payload.limit,
        }),
      });
      navigate(`/practice/${res.session.id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not start session.',
        'error'
      );
    } finally {
      setStartingId(null);
    }
  };

  const notesWithQuestions = notes.filter((n) => (n.questionCount || 0) > 0);

  return (
    <AppLayout
      title="Practice"
      breadcrumb="Dashboard / Practice"
      actions={
        <Link
          to="/notes"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          Manage Notes
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="h-36 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse" />
            <div className="h-36 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse" />
          </div>
          <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Quick Start Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-6 rounded-2xl ws-surface flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-red-500">
                  <AlertOctagon className="w-5 h-5" />
                  <span className="text-xs font-medium">Priority Revision</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-white">
                  Practice Blind Spots
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {blindSpotCount > 0
                    ? `Retry your ${blindSpotCount} confidently wrong question${blindSpotCount === 1 ? '' : 's'}, ranked by repeated mistakes.`
                    : 'No blind spots recorded yet. Answer questions with Sure or Guessing to build this queue.'}
                </p>
              </div>
              <button
                type="button"
                disabled={blindSpotCount === 0 || startingId === 'blindspots'}
                onClick={() =>
                  void startSession({ key: 'blindspots', mode: 'blindspots' })
                }
                className="self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors disabled:opacity-45 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {startingId === 'blindspots' ? 'Starting...' : 'Start Blind Spot Drill'}
              </button>
            </div>

            <div className="p-6 rounded-2xl ws-surface flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400">
                  <Shuffle className="w-5 h-5" />
                  <span className="text-xs font-medium">Cross-Topic Calibration</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-white">
                  Mixed Revision Session
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Pull up to 10 questions across all your notes, automatically prioritizing previously missed items.
                </p>
              </div>
              <button
                type="button"
                disabled={notesWithQuestions.length === 0 || startingId === 'mixed'}
                onClick={() =>
                  void startSession({ key: 'mixed', mode: 'mixed', limit: 10 })
                }
                className="self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors disabled:opacity-45 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {startingId === 'mixed' ? 'Starting...' : 'Start Mixed Practice'}
              </button>
            </div>
          </div>

          {/* Practice by Note */}
          <section>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-4">
              Practice by Note
            </h2>
            {notesWithQuestions.length === 0 ? (
              <div className="rounded-2xl ws-surface p-10 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  You don&apos;t have any generated questions yet. Open My Notes and click &ldquo;Generate Questions with AI&rdquo;.
                </p>
                <Link
                  to="/notes"
                  className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm"
                >
                  Go to My Notes
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {notesWithQuestions.map((note) => (
                  <div
                    key={note.id}
                    className="p-5 rounded-2xl ws-surface flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {note.subject} · {note.topic}
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                        {note.title}
                      </h3>
                      <p className="mt-2 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {note.questionCount} question
                        {note.questionCount === 1 ? '' : 's'} ready
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={startingId === note.id}
                      onClick={() =>
                        void startSession({
                          key: note.id,
                          noteId: note.id,
                          mode: 'note',
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-cyan-500/40 text-cyan-700 dark:text-cyan-400 hover:bg-cyan-500/10 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {startingId === note.id ? 'Starting...' : 'Start Quiz'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Session History */}
          <section>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-4">
              Session History
            </h2>
            {sessions.length === 0 ? (
              <div className="rounded-2xl ws-surface p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Completed and in-progress practice sessions will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl ws-surface">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-3.5 px-5">Session</th>
                      <th className="py-3.5 px-5">Progress</th>
                      <th className="py-3.5 px-5 text-right">Accuracy</th>
                      <th className="py-3.5 px-5 text-right">Blind Spots</th>
                      <th className="py-3.5 px-5 text-right">Date</th>
                      <th className="py-3.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
                    {sessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-white">
                          {s.title}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {s.answeredCount}/{s.totalQuestions}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-right tabular-nums text-slate-900 dark:text-white">
                          {s.accuracy ?? 0}%
                        </td>
                        <td className="py-3.5 px-5 font-mono text-right tabular-nums text-red-500">
                          {s.blindSpotsFound}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {new Date(s.startedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <Link
                            to={`/practice/${s.id}`}
                            className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline"
                          >
                            {s.completedAt ? 'Summary' : 'Continue'} →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </AppLayout>
  );
}
