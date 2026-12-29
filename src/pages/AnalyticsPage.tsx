import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { useTheme } from '@/src/contexts/ThemeContext';
import { apiRequest } from '@/src/lib/api';
import type { ProgressAnalytics } from '@/src/types';

export function AnalyticsPage() {
  const { theme } = useTheme();
  const [data, setData] = useState<ProgressAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<ProgressAnalytics>('/api/analytics/progress');
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load analytics data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const axisColor = theme === 'dark' ? '#9CA3AF' : '#64748B';
  const gridColor = theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#334155' : '#CBD5E1',
    borderRadius: '10px',
    fontSize: '12px',
  };

  return (
    <AppLayout
      title="Progress & Analytics"
      breadcrumb="Dashboard / Progress & Analytics"
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : !data || data.summary.totalAttempts === 0 ? (
        <div className="rounded-2xl ws-surface p-12 text-center max-w-xl mx-auto">
          <BarChart3 className="w-9 h-9 text-cyan-500 mx-auto" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Analytics unlock after your first practice
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Every chart on this page renders exclusively from your real attempts, confidence tags, and blind spot history.
          </p>
          <Link
            to="/practice"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm"
          >
            Start Practicing
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl ws-surface">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Attempts</p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {data.summary.totalAttempts}
              </p>
            </div>
            <div className="p-5 rounded-2xl ws-surface">
              <p className="text-xs text-slate-500 dark:text-slate-400">Overall Accuracy</p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-cyan-700 dark:text-cyan-400">
                {data.summary.accuracy}%
              </p>
            </div>
            <div className="p-5 rounded-2xl ws-surface">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Confidence Accuracy (When Sure)
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {data.summary.confidenceAccuracy}%
              </p>
            </div>
            <div className="p-5 rounded-2xl ws-surface">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Blind Spots ({data.summary.improvingBlindSpots} improving)
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-red-500">
                {data.summary.blindSpotCount}
              </p>
            </div>
          </div>

          {/* Charts 1 & 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl ws-surface">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                1. Weekly Learning Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Questions attempted vs. answered correctly over the last 7 days
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weeklyActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="day" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="attempts" name="Attempted" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="correct" name="Correct" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-2xl ws-surface">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                2. Accuracy Over Time
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Accuracy percentage across chronological practice sessions
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.accuracyOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="session" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} unit="%" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => [`${v}%`, 'Accuracy']} />
                    <Line
                      type="monotone"
                      dataKey="accuracy"
                      stroke="#22D3EE"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#22D3EE' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts 3 & 4 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl ws-surface">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                3. Confidence vs Correctness
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Distribution across all four Confidence Map quadrants
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.confidenceVsCorrectness.filter((c) => c.count > 0)}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {data.confidenceVsCorrectness
                        .filter((c) => c.count > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-2xl ws-surface">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                4. Topic-wise Performance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Accuracy percentage per studied topic
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.topicPerformance}
                    layout="vertical"
                    margin={{ left: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis type="number" domain={[0, 100]} unit="%" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={110}
                      stroke={axisColor}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => [`${v}%`, 'Accuracy']} />
                    <Bar dataKey="accuracy" name="Accuracy" fill="#3B82F6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Chart 5 */}
          <div className="p-6 rounded-2xl ws-surface">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              5. Blind Spot Improvement
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Blind spots triggered per session alongside overall session accuracy
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.blindSpotImprovement}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="session" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="blindSpots"
                    name="Blind Spots Found"
                    stroke="#EF4444"
                    fill="rgba(239,68,68,0.18)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Subject-wise Breakdown Table */}
          {data.subjectPerformance.length > 0 && (
            <div className="rounded-2xl ws-surface overflow-x-auto">
              <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Subject-wise Performance
                </h2>
              </div>
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-6">Subject</th>
                    <th className="py-3.5 px-6 text-right">Attempts</th>
                    <th className="py-3.5 px-6 text-right">Correct</th>
                    <th className="py-3.5 px-6 text-right">Blind Spots</th>
                    <th className="py-3.5 px-6 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
                  {data.subjectPerformance.map((s) => (
                    <tr key={s.subject}>
                      <td className="py-3.5 px-6 font-medium text-slate-900 dark:text-white">
                        {s.subject}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {s.attempts}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {s.correct}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums text-red-500">
                        {s.blindSpots}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {s.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
