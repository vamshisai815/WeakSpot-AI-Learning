import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, ClipboardCheck } from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { ConfidenceMapMatrix } from '@/src/components/ConfidenceMapMatrix';
import { apiRequest } from '@/src/lib/api';
import type { PracticeSession, QuadrantData } from '@/src/types';

export function ConfidenceMapPage() {
  const [quadrants, setQuadrants] = useState<QuadrantData[]>([]);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = selectedSession
        ? `?sessionId=${encodeURIComponent(selectedSession)}`
        : '';
      const [mapRes, historyRes] = await Promise.all([
        apiRequest<{ totalAttempts: number; quadrants: QuadrantData[] }>(
          `/api/analytics/confidence-map${qs}`
        ),
        apiRequest<{ sessions: PracticeSession[] }>('/api/practice/history'),
      ]);
      setQuadrants(mapRes.quadrants);
      setTotalAttempts(mapRes.totalAttempts);
      setSessions(historyRes.sessions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your Confidence Map.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedSession]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const blindSpotCount =
    quadrants.find((q) => q.key === 'BLIND_SPOT')?.count || 0;

  return (
    <AppLayout
      title="Confidence Map"
      breadcrumb="Dashboard / Confidence Map"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            aria-label="Filter by practice session"
            className="px-3 py-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 max-w-[200px]"
          >
            <option value="">All Practice Sessions</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          {blindSpotCount > 0 && (
            <Link
              to="/blind-spots"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              Blind Spots ({blindSpotCount})
            </Link>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-52 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : totalAttempts === 0 ? (
        <div className="rounded-2xl ws-surface p-12 text-center max-w-xl mx-auto">
          <ClipboardCheck className="w-9 h-9 text-cyan-500 mx-auto" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
            No attempts mapped yet
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Once you answer practice questions and tag each one as SURE or GUESSING, WeakSpot automatically plots every attempt into the four quadrants below.
          </p>
          <Link
            to="/practice"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold"
          >
            Start Practicing
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Click any quadrant to inspect its questions, compare your submitted answer with the note-backed explanation, and identify where confident mistakes cluster.
          </p>
          <ConfidenceMapMatrix
            quadrants={quadrants}
            totalAttempts={totalAttempts}
            interactive={true}
          />
        </div>
      )}
    </AppLayout>
  );
}
