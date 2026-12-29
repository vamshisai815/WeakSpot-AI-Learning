import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { ConfidenceMapMatrix } from '@/src/components/ConfidenceMapMatrix';
import { useToast } from '@/src/contexts/ToastContext';
import { apiRequest } from '@/src/lib/api';
import type {
  AttemptWithAnswer,
  ConfidenceCategory,
  ConfidenceLevel,
  PracticeSession,
  QuadrantData,
  Question,
} from '@/src/types';

const CATEGORY_META: Record<
  ConfidenceCategory,
  { label: string; badgeClass: string; desc: string }
> = {
  YOU_KNOW_IT: {
    label: 'YOU KNOW IT',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    desc: 'Confident and correct — solid understanding.',
  },
  BLIND_SPOT: {
    label: 'BLIND SPOT',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/40',
    desc: 'Confident but incorrect — added to your Blind Spot List.',
  },
  MAY_BE_LUCK: {
    label: 'MAY BE LUCK',
    badgeClass: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30',
    desc: 'Correct, though you marked Guessing — worth verifying.',
  },
  NEEDS_REVISION: {
    label: 'NEEDS REVISION',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30',
    desc: 'Uncertain and incorrect — focus revision here.',
  },
};

export function PracticeSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [session, setSession] = useState<PracticeSession | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [draftConfidence, setDraftConfidence] = useState<
    Record<string, ConfidenceLevel | null>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showSummary, setShowSummary] = useState(false);
  const [summaryQuadrants, setSummaryQuadrants] = useState<QuadrantData[]>([]);
  const [summaryTotal, setSummaryTotal] = useState(0);

  const loadSummary = useCallback(async () => {
    if (!sessionId) return;
    try {
      const mapRes = await apiRequest<{
        totalAttempts: number;
        quadrants: QuadrantData[];
      }>(`/api/analytics/confidence-map?sessionId=${encodeURIComponent(sessionId)}`);
      setSummaryQuadrants(mapRes.quadrants);
      setSummaryTotal(mapRes.totalAttempts);
    } catch {
      // ignore summary fetch error silently; handled in UI
    }
  }, [sessionId]);

  const loadSession = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        session: PracticeSession;
        questions: Question[];
      }>(`/api/practice/sessions/${sessionId}`);
      setSession(res.session);
      setQuestions(res.questions);

      const firstUnanswered = res.questions.findIndex((q) => !q.attempt);
      if (firstUnanswered === -1 && res.questions.length > 0) {
        setShowSummary(true);
        await loadSummary();
      } else if (firstUnanswered >= 0) {
        setCurrentIndex(firstUnanswered);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load practice session.'
      );
    } finally {
      setLoading(false);
    }
  }, [sessionId, loadSummary]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const currentQuestion = questions[currentIndex] || null;
  const submittedAttempt: AttemptWithAnswer | null =
    (currentQuestion?.attempt as AttemptWithAnswer | null) || null;

  const selectedAnswer = currentQuestion ? draftAnswers[currentQuestion.id] || '' : '';
  const selectedConfidence = currentQuestion
    ? draftConfidence[currentQuestion.id] || null
    : null;

  const handleSubmit = async () => {
    if (!sessionId || !currentQuestion) return;
    if (!selectedAnswer.trim()) {
      showToast('Please select or type your answer first.', 'error');
      return;
    }
    if (!selectedConfidence) {
      showToast('Please select SURE or GUESSING before submitting.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        attempt: AttemptWithAnswer;
        correctAnswer: string;
        explanation: string;
        blindSpotAdded?: boolean;
        session: PracticeSession;
      }>('/api/practice/submit', {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          questionId: currentQuestion.id,
          studentAnswer: selectedAnswer.trim(),
          confidenceLevel: selectedConfidence,
        }),
      });

      const mergedAttempt: AttemptWithAnswer = {
        ...res.attempt,
        correctAnswer: res.correctAnswer,
        explanation: res.explanation,
      };

      setQuestions((prev) =>
        prev.map((q) =>
          q.id === currentQuestion.id ? { ...q, attempt: mergedAttempt } : q
        )
      );
      setSession(res.session);

      if (res.blindSpotAdded) {
        showToast('Blind Spot detected and added to your Blind Spot List.', 'error');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to submit answer.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSummary = async () => {
    if (!sessionId) return;
    try {
      await apiRequest('/api/practice/complete', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      });
    } catch {
      // still show summary of submitted items
    }
    await loadSummary();
    setShowSummary(true);
  };

  const handleRetryBlindSpots = async () => {
    try {
      const res = await apiRequest<{ session: { id: string } }>(
        '/api/blindspots/practice',
        { method: 'POST', body: JSON.stringify({}) }
      );
      navigate(`/practice/${res.session.id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No blind spots ready to practice.',
        'error'
      );
    }
  };

  const answeredCount = questions.filter((q) => Boolean(q.attempt)).length;
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <AppLayout
      title={session?.title || 'Practice Session'}
      breadcrumb="Dashboard / Practice / Session"
      actions={
        <Link
          to="/practice"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Sessions
        </Link>
      }
    >
      {loading ? (
        <div className="max-w-3xl mx-auto h-96 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse" />
      ) : error ? (
        <div className="max-w-2xl mx-auto p-6 rounded-2xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : showSummary && session ? (
        <div className="space-y-8">
          <div className="rounded-2xl ws-surface p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                  Session Summary
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {session.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Review your Confidence Map for this session and drill any blind spots you uncovered.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4 shrink-0">
                <div className="text-center px-4 py-3 rounded-xl bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Score</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {session.score}/{session.answeredCount}
                  </p>
                </div>
                <div className="text-center px-4 py-3 rounded-xl bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Accuracy</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-cyan-700 dark:text-cyan-400">
                    {session.answeredCount > 0
                      ? Math.round((session.score / session.answeredCount) * 100)
                      : 0}
                    %
                  </p>
                </div>
                <div className="text-center px-4 py-3 rounded-xl bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Blind Spots</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-red-500">
                    {session.blindSpotsFound}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {session.blindSpotsFound > 0 && (
                <button
                  type="button"
                  onClick={() => void handleRetryBlindSpots()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold cursor-pointer"
                >
                  <AlertOctagon className="w-4 h-4" />
                  Practice Blind Spots
                </button>
              )}
              <Link
                to="/confidence-map"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold"
              >
                Open Full Confidence Map
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>

          <ConfidenceMapMatrix
            quadrants={summaryQuadrants}
            totalAttempts={summaryTotal}
            interactive={true}
            initialSelected={session.blindSpotsFound > 0 ? 'BLIND_SPOT' : null}
          />
        </div>
      ) : (
        currentQuestion && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Progress Header */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span className="font-mono tabular-nums">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="font-mono tabular-nums">
                  {answeredCount}/{questions.length} submitted ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="rounded-2xl ws-surface p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{currentQuestion.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{currentQuestion.difficulty}</span>
                  {currentQuestion.source === 'fallback' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-600 dark:text-amber-400">
                        Fallback Extractor
                      </span>
                    </>
                  )}
                </div>
                {currentQuestion.isBlindSpot && (
                  <span className="font-medium text-red-600 dark:text-red-400">
                    Previously missed blind spot
                  </span>
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white leading-snug">
                {currentQuestion.questionText}
              </h2>

              {/* Answer Input Area */}
              {currentQuestion.questionType === 'short_answer' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Your Answer
                  </label>
                  <textarea
                    rows={3}
                    disabled={Boolean(submittedAttempt)}
                    value={
                      submittedAttempt ? submittedAttempt.studentAnswer : selectedAnswer
                    }
                    onChange={(e) =>
                      setDraftAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: e.target.value,
                      }))
                    }
                    placeholder="Type your answer concisely based on your notes..."
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-80"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const active = submittedAttempt
                      ? submittedAttempt.studentAnswer.toLowerCase() === opt.toLowerCase()
                      : selectedAnswer === opt;
                    const isCorrectOpt =
                      submittedAttempt &&
                      submittedAttempt.correctAnswer.toLowerCase() === opt.toLowerCase();
                    const isWrongSelected =
                      submittedAttempt && active && !submittedAttempt.isCorrect;

                    let styleClass =
                      'border-slate-200 dark:border-slate-700 hover:border-cyan-500/60 bg-slate-50/50 dark:bg-[#0B1120]/60';
                    if (submittedAttempt) {
                      if (isCorrectOpt) {
                        styleClass =
                          'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                      } else if (isWrongSelected) {
                        styleClass =
                          'border-red-500 bg-red-500/12 text-red-900 dark:text-red-200';
                      } else {
                        styleClass =
                          'border-slate-200 dark:border-slate-800 opacity-65';
                      }
                    } else if (active) {
                      styleClass =
                        'border-cyan-400 bg-cyan-500/12 ring-1 ring-cyan-400';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(submittedAttempt)}
                        onClick={() =>
                          setDraftAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: opt,
                          }))
                        }
                        className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-all flex items-center gap-3 ${styleClass} ${
                          submittedAttempt ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 w-5 shrink-0">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="flex-1 leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Mandatory Confidence Selector */}
              {!submittedAttempt && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    How confident are you in this answer? (Required)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftConfidence((prev) => ({
                          ...prev,
                          [currentQuestion.id]: 'SURE',
                        }))
                      }
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selectedConfidence === 'SURE'
                          ? 'border-cyan-400 bg-cyan-500/12 ring-1 ring-cyan-400'
                          : 'border-slate-200 dark:border-slate-700 hover:border-cyan-500/50 bg-slate-50/50 dark:bg-[#0B1120]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                        <ShieldCheck className="w-4 h-4 text-cyan-500" />
                        SURE
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        I am confident that my answer is correct.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setDraftConfidence((prev) => ({
                          ...prev,
                          [currentQuestion.id]: 'GUESSING',
                        }))
                      }
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selectedConfidence === 'GUESSING'
                          ? 'border-amber-400 bg-amber-500/12 ring-1 ring-amber-400'
                          : 'border-slate-200 dark:border-slate-700 hover:border-amber-500/50 bg-slate-50/50 dark:bg-[#0B1120]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                        <HelpCircle className="w-4 h-4 text-amber-500" />
                        GUESSING
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        I am not completely sure about my answer.
                      </p>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={submitting || !selectedAnswer.trim() || !selectedConfidence}
                    onClick={() => void handleSubmit()}
                    className="w-full py-3 px-4 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {submitting ? 'Checking answer...' : 'Submit Answer'}
                  </button>
                </div>
              )}

              {/* Feedback After Submission */}
              {submittedAttempt && (
                <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                  <div
                    className={`p-4 rounded-xl border ${CATEGORY_META[submittedAttempt.confidenceCategory].badgeClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-bold">
                        {submittedAttempt.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <AlertOctagon className="w-4 h-4" />
                        )}
                        {CATEGORY_META[submittedAttempt.confidenceCategory].label}
                      </span>
                      <span className="text-xs font-mono">
                        {submittedAttempt.confidenceLevel} ·{' '}
                        {submittedAttempt.isCorrect ? 'RIGHT' : 'WRONG'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed">
                      {CATEGORY_META[submittedAttempt.confidenceCategory].desc}
                    </p>
                  </div>

                  <div className="space-y-2 text-sm">
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Correct answer:{' '}
                      </span>
                      <span className="text-slate-900 dark:text-white">
                        {submittedAttempt.correctAnswer}
                      </span>
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {submittedAttempt.explanation}
                    </p>
                  </div>
                </div>
              )}

              {/* Navigation Footer */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>

                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={answeredCount === 0}
                    onClick={() => void handleOpenSummary()}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    View Session Summary
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </AppLayout>
  );
}
