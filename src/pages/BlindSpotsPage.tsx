import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  Play,
  Search,
} from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { useToast } from '@/src/contexts/ToastContext';
import { apiRequest } from '@/src/lib/api';
import type { BlindSpotItem } from '@/src/types';

export function BlindSpotsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [items, setItems] = useState<BlindSpotItem[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [startingPractice, setStartingPractice] = useState(false);

  const loadBlindSpots = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (subjectFilter) params.set('subject', subjectFilter);
      if (topicFilter) params.set('topic', topicFilter);

      const res = await apiRequest<{
        blindSpots: BlindSpotItem[];
        subjects: string[];
        topics: string[];
      }>(`/api/blindspots?${params.toString()}`);
      setItems(res.blindSpots);
      setSubjects(res.subjects);
      setTopics(res.topics);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load blind spots.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, topicFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBlindSpots();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadBlindSpots]);

  const toggleReviewed = async (item: BlindSpotItem) => {
    setUpdatingId(item.id);
    try {
      await apiRequest(`/api/blindspots/${item.id}/reviewed`, {
        method: 'PUT',
        body: JSON.stringify({ reviewed: !item.reviewed }),
      });
      setItems((prev) =>
        prev.map((b) =>
          b.id === item.id ? { ...b, reviewed: !item.reviewed } : b
        )
      );
      showToast(
        !item.reviewed ? 'Marked as reviewed.' : 'Moved back to active review.',
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not update status.',
        'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const practiceBlindSpots = async (ids?: string[]) => {
    setStartingPractice(true);
    try {
      const res = await apiRequest<{ session: { id: string } }>(
        '/api/blindspots/practice',
        {
          method: 'POST',
          body: JSON.stringify(ids ? { blindSpotIds: ids } : {}),
        }
      );
      navigate(`/practice/${res.session.id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to start blind spot session.',
        'error'
      );
    } finally {
      setStartingPractice(false);
    }
  };

  return (
    <AppLayout
      title="Blind Spots"
      breadcrumb="Dashboard / Blind Spots"
      actions={
        items.length > 0 ? (
          <button
            type="button"
            disabled={startingPractice}
            onClick={() => void practiceBlindSpots()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            Practice All
          </button>
        ) : undefined
      }
    >
      <div className="mb-6 space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Every question where you felt SURE yet answered incorrectly is tracked here. Blind spots are never erased after a single right answer — WeakSpot tracks your mistake count and consecutive correct streak so you build durable mastery.
        </p>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search blind spots by question, answer, subject, or topic..."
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
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl ws-surface p-12 text-center">
          <AlertOctagon className="w-8 h-8 text-emerald-500 mx-auto" />
          <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-white">
            {search || subjectFilter || topicFilter
              ? 'No matching blind spots'
              : 'No blind spots detected yet'}
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {search || subjectFilter || topicFilter
              ? 'Try clearing your search or filters.'
              : 'Whenever you answer a practice question incorrectly while marking SURE, it will appear here automatically for priority revision.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="p-6 rounded-2xl ws-surface space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{item.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Identified {new Date(item.identifiedAt).toLocaleDateString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-red-600 dark:text-red-400 font-medium font-mono tabular-nums">
                        {item.mistakeCount} mistake{item.mistakeCount === 1 ? '' : 's'}
                      </span>
                      {item.correctStreak > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium font-mono tabular-nums">
                            {item.correctStreak} right streak
                          </span>
                        </>
                      )}
                      {item.reviewed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-cyan-600 dark:text-cyan-400 font-medium">
                            Reviewed
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.questionText}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={updatingId === item.id}
                      onClick={() => void toggleReviewed(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        item.reviewed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item.reviewed ? 'Reviewed' : 'Mark as Reviewed'}
                    </button>
                    <button
                      type="button"
                      disabled={startingPractice}
                      onClick={() => void practiceBlindSpots([item.id])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Practice Again
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 text-sm">
                  <div>
                    <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">
                      Your last incorrect answer
                    </p>
                    <p className="text-slate-800 dark:text-slate-200">
                      {item.lastWrongAnswer || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-1">
                      Correct answer
                    </p>
                    <p className="text-slate-900 dark:text-white font-medium">
                      {item.correctAnswer}
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.explanation}
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) => (prev === item.id ? null : item.id))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                    {isExpanded
                      ? 'Hide Question History'
                      : `View Question History (${item.attemptCount})`}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 px-4">
                      {item.recentHistory.map((h) => (
                        <div
                          key={h.id}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-x-2">
                            <span
                              className={
                                h.isCorrect
                                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                  : 'text-red-600 dark:text-red-400 font-semibold'
                              }
                            >
                              {h.isCorrect ? 'Right' : 'Wrong'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{h.confidenceLevel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-600 dark:text-slate-400">
                              Answer: {h.studentAnswer}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {new Date(h.attemptedAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
