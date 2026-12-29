import { useState } from 'react';
import {
  AlertOctagon,
  BookOpenCheck,
  CheckCircle2,
  HelpCircle,
  X,
} from 'lucide-react';
import type { ConfidenceCategory, QuadrantData } from '@/src/types';

interface QuadrantVisualStyle {
  badgeText: string;
  axisLabel: string;
  cardClass: string;
  activeClass: string;
  iconColor: string;
  barColor: string;
  Icon: typeof CheckCircle2;
}

const QUADRANT_STYLES: Record<ConfidenceCategory, QuadrantVisualStyle> = {
  YOU_KNOW_IT: {
    badgeText: 'SURE + RIGHT',
    axisLabel: 'High Confidence · Correct',
    cardClass:
      'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-500/25 hover:border-emerald-500/55',
    activeClass: 'ring-2 ring-emerald-500/70 border-emerald-500',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    barColor: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  BLIND_SPOT: {
    badgeText: 'SURE + WRONG',
    axisLabel: 'High Confidence · Incorrect',
    cardClass:
      'bg-red-50/70 dark:bg-red-950/25 border-red-500/30 hover:border-red-500/65',
    activeClass: 'ring-2 ring-red-500/70 border-red-500',
    iconColor: 'text-red-600 dark:text-red-400',
    barColor: 'bg-red-500',
    Icon: AlertOctagon,
  },
  MAY_BE_LUCK: {
    badgeText: 'GUESSING + RIGHT',
    axisLabel: 'Low Confidence · Correct',
    cardClass:
      'bg-yellow-50/70 dark:bg-yellow-950/20 border-yellow-500/30 hover:border-yellow-500/60',
    activeClass: 'ring-2 ring-yellow-500/70 border-yellow-500',
    iconColor: 'text-yellow-600 dark:text-yellow-400',
    barColor: 'bg-yellow-500',
    Icon: HelpCircle,
  },
  NEEDS_REVISION: {
    badgeText: 'GUESSING + WRONG',
    axisLabel: 'Low Confidence · Incorrect',
    cardClass:
      'bg-orange-50/70 dark:bg-orange-950/20 border-orange-500/30 hover:border-orange-500/60',
    activeClass: 'ring-2 ring-orange-500/70 border-orange-500',
    iconColor: 'text-orange-600 dark:text-orange-400',
    barColor: 'bg-orange-500',
    Icon: BookOpenCheck,
  },
};

export function ConfidenceMapMatrix({
  quadrants,
  totalAttempts,
  interactive = true,
  initialSelected = null,
}: {
  quadrants: QuadrantData[];
  totalAttempts: number;
  interactive?: boolean;
  initialSelected?: ConfidenceCategory | null;
}) {
  const [selectedKey, setSelectedKey] = useState<ConfidenceCategory | null>(
    initialSelected
  );

  const selectedQuadrant = quadrants.find((q) => q.key === selectedKey) || null;

  return (
    <div className="space-y-6">
      {/* Axis legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Top row: Confident (SURE) · Bottom row: Uncertain (GUESSING)</span>
        <span className="font-mono tabular-nums">
          Total analyzed: {totalAttempts}
        </span>
      </div>

      {/* 2x2 Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quadrants.map((q) => {
          const style = QUADRANT_STYLES[q.key];
          const Icon = style.Icon;
          const isSelected = selectedKey === q.key;

          return (
            <button
              key={q.key}
              type="button"
              disabled={!interactive}
              onClick={() =>
                interactive &&
                setSelectedKey((prev) => (prev === q.key ? null : q.key))
              }
              className={`text-left p-6 rounded-2xl border transition-all duration-150 ${style.cardClass} ${
                isSelected ? style.activeClass : ''
              } ${interactive ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400' : 'cursor-default'}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {style.badgeText}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {q.label}
                  </h3>
                </div>
                <Icon className={`w-6 h-6 shrink-0 ${style.iconColor}`} />
              </div>

              <div className="mt-5 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                  {q.count}
                </span>
                <span className="font-mono text-sm tabular-nums text-slate-600 dark:text-slate-400">
                  {q.percentage}% of attempts
                </span>
              </div>

              {/* Percentage bar */}
              <div className="mt-3 h-1.5 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${style.barColor}`}
                  style={{ width: `${Math.min(100, Math.max(q.count > 0 ? 4 : 0, q.percentage))}%` }}
                />
              </div>

              <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {q.meaning}
              </p>

              {q.relatedTopics.length > 0 && (
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 truncate">
                  Topics: {q.relatedTopics.join(' · ')}
                </p>
              )}

              {interactive && (
                <p className="mt-4 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {isSelected
                    ? 'Hide questions'
                    : q.count > 0
                      ? `Inspect ${q.count} question${q.count === 1 ? '' : 's'} →`
                      : 'No questions in this quadrant yet'}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Quadrant Detail Panel */}
      {interactive && selectedQuadrant && (
        <div className="rounded-2xl ws-surface p-6">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {QUADRANT_STYLES[selectedQuadrant.key].badgeText} ·{' '}
                {selectedQuadrant.count} question
                {selectedQuadrant.count === 1 ? '' : 's'}
              </p>
              <h4 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                {selectedQuadrant.label}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              aria-label="Close quadrant details"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {selectedQuadrant.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No attempts recorded in this quadrant yet. Complete a practice session to populate it.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80 mt-2">
              {selectedQuadrant.items.map((item) => (
                <div key={item.attemptId} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>{item.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(item.attemptedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                    {item.questionText}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        Your answer:{' '}
                      </span>
                      <span
                        className={
                          item.isCorrect
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : 'text-red-600 dark:text-red-400 font-medium'
                        }
                      >
                        {item.studentAnswer}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">
                        Correct answer:{' '}
                      </span>
                      <span className="text-slate-900 dark:text-slate-200 font-medium">
                        {item.correctAnswer}
                      </span>
                    </div>
                  </div>
                  {item.explanation && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                      {item.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
