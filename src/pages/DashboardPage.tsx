import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Grid2x2,
  Play,
  Plus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '@/src/components/AppLayout';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { apiRequest } from '@/src/lib/api';
import type { DashboardData } from '@/src/types';

export function DashboardPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DashboardData>('/api/analytics/dashboard');
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const isBrandNew =
    data &&
    data.stats.notesCount === 0 &&
    data.stats.questionsAttempted === 0 &&
    data.stats.practiceSessions === 0;

  const axisColor = theme === 'dark' ? '#9CA3AF' : '#64748B';
  const gridColor = theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';

  return (
    <AppLayout
      title={`Welcome back, ${user?.name || 'Student'}!`}
      breadcrumb="Dashboard"
      actions={
        <Link
          to="/notes"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Note
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse" />
            <div className="lg:col-span-4 h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse" />
          </div>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm">{error}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : isBrandNew ? (
        <div className="rounded-3xl ws-surface p-8 sm:p-14 text-center max-w-2xl mx-auto my-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <BookOpen className="w-7 h-7" />
          </div>
          <h2 className="mt-6 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Start uncovering your blind spots
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            Paste your first set of study notes, generate AI questions strictly from your material, and tag Sure or Guessing on each answer to populate your Confidence Map.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/notes"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-colors"
            >
              Start Learning
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/confidence-map"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium text-sm transition-colors"
            >
              Explore Confidence Map
            </Link>
          </div>
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* 5 Core Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Topics Studied', value: data.stats.topicsStudied },
                { label: 'Questions Attempted', value: data.stats.questionsAttempted },
                { label: 'Correct Answers', value: data.stats.correctAnswers },
                {
                  label: 'Blind Spots Found',
                  value: data.stats.blindSpotsFound,
                  accent: data.stats.blindSpotsFound > 0 ? 'text-red-500' : undefined,
                },
                { label: 'Practice Sessions', value: data.stats.practiceSessions },
              ].map((stat) => (
                <div key={stat.label} className="p-5 rounded-2xl ws-surface">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                  <p
                    className={`mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${
                      stat.accent || 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Continue Learning Banner */}
            {(data.continueLearning || data.latestNote) && (
              <div className="rounded-2xl ws-surface p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                    Continue Learning
                  </p>
                  {data.continueLearning ? (
                    <>
                      <h2 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {data.continueLearning.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {data.continueLearning.answeredCount} of{' '}
                        {data.continueLearning.totalQuestions} questions answered
                      </p>
                    </>
                  ) : (
                    data.latestNote && (
                      <>
                        <h2 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                          {data.latestNote.title}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {data.latestNote.subject} · {data.latestNote.topic} ·{' '}
                          {data.latestNote.wordCount} words
                        </p>
                      </>
                    )
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {data.continueLearning ? (
                    <Link
                      to={`/practice/${data.continueLearning.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <Play className="w-4 h-4" />
                      Resume Practice
                    </Link>
                  ) : (
                    <Link
                      to="/notes"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      Open Notes
                    </Link>
                  )}
                  {data.stats.blindSpotsFound > 0 && (
                    <Link
                      to="/blind-spots"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-sm font-medium transition-colors whitespace-nowrap"
                    >
                      <AlertOctagon className="w-4 h-4" />
                      Review Blind Spots
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Main Grid: Learning Progress Chart + Confidence Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl ws-surface p-6">
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Learning Progress
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Accuracy across your most recent practice sessions
                    </p>
                  </div>
                  <Link
                    to="/analytics"
                    className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Full Analytics →
                  </Link>
                </div>

                {data.learningProgress.length === 0 ? (
                  <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400">
                    <p>Complete a practice session to see your progress curve.</p>
                    <Link
                      to="/practice"
                      className="mt-3 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                    >
                      Go to Practice
                    </Link>
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.learningProgress}>
                        <defs>
                          <linearGradient id="accuracyFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis
                          dataKey="label"
                          stroke={axisColor}
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          stroke={axisColor}
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          unit="%"
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF',
                            borderColor: theme === 'dark' ? '#334155' : '#CBD5E1',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                          formatter={(value: unknown) => [`${value}%`, 'Accuracy']}
                        />
                        <Area
                          type="monotone"
                          dataKey="accuracy"
                          stroke="#22D3EE"
                          strokeWidth={2.5}
                          fill="url(#accuracyFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-2xl ws-surface p-6 flex flex-col">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Confidence Overview
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Breakdown of all submitted attempts
                    </p>
                  </div>
                  <Link
                    to="/confidence-map"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Grid2x2 className="w-3.5 h-3.5" />
                    Open Map
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 flex-1">
                  {[
                    {
                      label: 'You Know It',
                      sub: 'Sure + Right',
                      count: data.confidenceOverview.YOU_KNOW_IT,
                      cls: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
                    },
                    {
                      label: 'Blind Spot',
                      sub: 'Sure + Wrong',
                      count: data.confidenceOverview.BLIND_SPOT,
                      cls: 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400',
                    },
                    {
                      label: 'May Be Luck',
                      sub: 'Guess + Right',
                      count: data.confidenceOverview.MAY_BE_LUCK,
                      cls: 'bg-yellow-500/10 border-yellow-500/25 text-yellow-700 dark:text-yellow-400',
                    },
                    {
                      label: 'Needs Revision',
                      sub: 'Guess + Wrong',
                      count: data.confidenceOverview.NEEDS_REVISION,
                      cls: 'bg-orange-500/10 border-orange-500/25 text-orange-700 dark:text-orange-400',
                    },
                  ].map((q) => (
                    <Link
                      key={q.label}
                      to="/confidence-map"
                      className={`p-4 rounded-xl border transition-opacity hover:opacity-90 flex flex-col justify-between ${q.cls}`}
                    >
                      <div>
                        <p className="text-[11px] font-medium opacity-80">{q.sub}</p>
                        <p className="mt-0.5 text-sm font-semibold">{q.label}</p>
                      </div>
                      <p className="mt-4 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                        {q.count}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Grid: Weak Topics + Recent Practice Sessions + Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Weak Topics */}
              <div className="rounded-2xl ws-surface p-6">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
                  Weak Topics
                </h2>
                {data.weakTopics.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
                    No weak topics identified yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {data.weakTopics.map((t) => (
                      <div key={`${t.subject}-${t.topic}`} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {t.topic}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {t.subject} · {t.blindSpots} blind spot
                            {t.blindSpots === 1 ? '' : 's'}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                          {t.accuracy}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Practice Sessions */}
              <div className="rounded-2xl ws-surface p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Recent Sessions
                  </h2>
                  <Link
                    to="/practice"
                    className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {data.recentSessions.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
                    Your practice sessions will appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {data.recentSessions.map((s) => (
                      <Link
                        key={s.id}
                        to={`/practice/${s.id}`}
                        className="py-3 flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {s.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {s.score}/{s.answeredCount} correct ·{' '}
                            {new Date(s.startedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-cyan-700 dark:text-cyan-400 shrink-0">
                          {s.accuracy ?? 0}%
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Activity */}
              <div className="rounded-2xl ws-surface p-6">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
                  Recent Activity
                </h2>
                {data.recentActivity.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
                    Activity will appear as you save notes and practice.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {data.recentActivity.map((act) => (
                      <Link
                        key={act.id}
                        to={act.href}
                        className="block py-3 hover:opacity-85 transition-opacity"
                      >
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {act.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {act.detail} · {new Date(act.timestamp).toLocaleDateString()}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </AppLayout>
  );
}
