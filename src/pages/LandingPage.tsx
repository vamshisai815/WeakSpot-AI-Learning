import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Grid2x2,
  Repeat,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { PublicLayout } from '@/src/components/PublicLayout';
import { ConfidenceMapMatrix } from '@/src/components/ConfidenceMapMatrix';
import type { QuadrantData } from '@/src/types';

const PREVIEW_QUADRANTS: QuadrantData[] = [
  {
    key: 'YOU_KNOW_IT',
    label: 'YOU KNOW IT',
    meaning: 'You answered correctly and were confident. Keep moving forward.',
    color: 'green',
    count: 14,
    percentage: 47,
    relatedTopics: ['Binary Search', 'TCP Handshake'],
    items: [
      {
        attemptId: 'prev-1',
        questionId: 'prev-q1',
        sessionId: 'prev-s',
        questionText: 'What is the worst-case time complexity of binary search on a sorted array?',
        subject: 'Algorithms',
        topic: 'Binary Search',
        studentAnswer: 'O(log n)',
        correctAnswer: 'O(log n)',
        explanation: 'Each comparison discards half of the remaining sorted search range.',
        confidenceLevel: 'SURE',
        isCorrect: true,
        attemptedAt: '2026-12-28T10:00:00.000Z',
      },
    ],
  },
  {
    key: 'BLIND_SPOT',
    label: 'BLIND SPOT',
    meaning: 'You were confident but answered incorrectly. Automatically added to your Blind Spot List.',
    color: 'red',
    count: 6,
    percentage: 20,
    relatedTopics: ['Normalization', 'Deadlocks'],
    items: [
      {
        attemptId: 'prev-2',
        questionId: 'prev-q2',
        sessionId: 'prev-s',
        questionText: 'Does Third Normal Form (3NF) guarantee that every determinant is a candidate key?',
        subject: 'DBMS',
        topic: 'Normalization',
        studentAnswer: 'Yes, always',
        correctAnswer: 'No — that is Boyce-Codd Normal Form (BCNF).',
        explanation: '3NF allows transitive dependencies involving prime attributes; BCNF strictly requires every determinant to be a superkey.',
        confidenceLevel: 'SURE',
        isCorrect: false,
        attemptedAt: '2026-12-28T10:04:00.000Z',
      },
    ],
  },
  {
    key: 'MAY_BE_LUCK',
    label: 'MAY BE LUCK',
    meaning: 'You answered correctly, but marked Guessing. Verify before exam day.',
    color: 'yellow',
    count: 5,
    percentage: 17,
    relatedTopics: ['Virtual Memory'],
    items: [
      {
        attemptId: 'prev-3',
        questionId: 'prev-q3',
        sessionId: 'prev-s',
        questionText: 'Which replacement policy suffers from Belady’s anomaly?',
        subject: 'Operating Systems',
        topic: 'Virtual Memory',
        studentAnswer: 'FIFO',
        correctAnswer: 'FIFO',
        explanation: 'Increasing the number of page frames can paradoxically increase page faults under FIFO.',
        confidenceLevel: 'GUESSING',
        isCorrect: true,
        attemptedAt: '2026-12-28T10:07:00.000Z',
      },
    ],
  },
  {
    key: 'NEEDS_REVISION',
    label: 'NEEDS REVISION',
    meaning: 'You knew you were uncertain and missed the question. Ideal target for focused restudy.',
    color: 'orange',
    count: 5,
    percentage: 16,
    relatedTopics: ['ACID Properties'],
    items: [
      {
        attemptId: 'prev-4',
        questionId: 'prev-q4',
        sessionId: 'prev-s',
        questionText: 'Which isolation anomaly allows a transaction to read uncommitted changes?',
        subject: 'DBMS',
        topic: 'ACID Properties',
        studentAnswer: 'Phantom read',
        correctAnswer: 'Dirty read',
        explanation: 'A dirty read occurs when a transaction reads data written by another uncommitted transaction.',
        confidenceLevel: 'GUESSING',
        isCorrect: false,
        attemptedAt: '2026-12-28T10:11:00.000Z',
      },
    ],
  },
];

const FAQ_ITEMS = [
  {
    q: 'How is WeakSpot different from a normal quiz app?',
    a: 'Traditional quiz tools only tell you right or wrong. WeakSpot pairs every answer with your self-reported confidence (SURE or GUESSING) so you immediately catch the concepts where you are confidently wrong — the exact mistakes that cost marks in exams.',
  },
  {
    q: 'Where do the practice questions come from?',
    a: 'You paste or write your own lecture notes inside My Notes. Google Gemini generates multiple-choice, true/false, and short-answer questions strictly from your submitted material without inventing outside facts.',
  },
  {
    q: 'Does a blind spot disappear as soon as I get it right once?',
    a: 'No. WeakSpot tracks your mistake count and consecutive correct streak over repeated practice sessions and prioritizes previously missed items in future revision queues.',
  },
  {
    q: 'What happens if the AI service is temporarily unavailable?',
    a: 'WeakSpot reports the error clearly and lets you retry. When needed, it can extract basic fallback questions directly from your note sentences and transparently labels them as fallback-generated.',
  },
  {
    q: 'Are my study notes private?',
    a: 'Yes. Every note, question, attempt, and blind spot is scoped strictly to your authenticated account. Submitted note text is sent to Google Gemini only when you trigger question generation or short-answer grading, and you can delete your notes or account anytime in Settings.',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400">
                WeakSpot by Team NEXOA · Find the blind spot before the exam does.
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-950 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
              >
                Think You Know It? Let&apos;s Find Out.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Stop revising what you already know. Discover what you think you know but actually don&apos;t.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  Start Practicing
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>AI questions from your own notes</span>
                <span aria-hidden="true">·</span>
                <span>Sure vs. Guessing calibration</span>
                <span aria-hidden="true">·</span>
                <span>2x2 Confidence Map</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0B1120] aspect-[16/10] relative">
                <img
                  src="/src/assets/images/hero_study_analysis_1798562248592.jpg"
                  alt="Translucent geometric glass layers representing WeakSpot study analysis"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/85 via-[#0B1120]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#0B1120]/80 backdrop-blur-md border border-white/15">
                    <p className="text-[11px] font-medium text-emerald-400">SURE + RIGHT</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">You Know It</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0B1120]/80 backdrop-blur-md border border-red-400/35">
                    <p className="text-[11px] font-medium text-red-400">SURE + WRONG</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">Blind Spot</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Problem We Solve */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <h2
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Familiarity feels like mastery. Until the exam proves otherwise.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Rereading highlighted notes builds recognition, not recall. Students walk into exams feeling confident about concepts they have silently misunderstood, while spending scarce revision hours reviewing chapters they already know.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  False confidence
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Scores hide whether a right answer was true understanding or a lucky guess.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Silent misconceptions
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Wrong answers marked confident are the highest-risk errors on exam day.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Unfocused revision
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Without calibrated feedback, students revise familiar notes instead of weak spots.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How WeakSpot Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/80 dark:border-slate-800/70 bg-white dark:bg-[#111827]/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
              How WeakSpot Works
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Four deliberate steps from raw lecture notes to a calibrated revision queue.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01',
                title: 'Paste your notes',
                body: 'Save lecture notes organized by subject and topic in your personal library.',
              },
              {
                num: '02',
                title: 'Generate AI questions',
                body: 'Choose question count, type, and difficulty. Gemini writes questions strictly from your notes.',
              },
              {
                num: '03',
                title: 'Tag Sure or Guessing',
                body: 'Answer every question and declare your confidence before seeing feedback.',
              },
              {
                num: '04',
                title: 'Fix your blind spots',
                body: 'Inspect the 2x2 Confidence Map and prioritize confidently wrong concepts on retry.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-6 rounded-2xl ws-surface flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-sm font-medium text-cyan-700 dark:text-cyan-400 tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Core Features (Asymmetric Bento Grid) */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            Core Features
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Every workflow connects directly from your notes to persistent analytics.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl ws-surface overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-[#0B1120] overflow-hidden">
              <img
                src="/src/assets/images/feature_notes_ai_1798562248527.jpg"
                alt="Study notes organized into a four-quadrant assessment matrix"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-2">
              <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-400">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-medium">Grounded AI Generation</span>
              </div>
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Questions built strictly from your own study notes
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Generate Multiple Choice, True/False, and Short Answer questions tailored to Easy, Medium, or Hard difficulty. If notes lack sufficient detail, WeakSpot tells you instead of inventing facts.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 gap-6">
            <div className="p-6 rounded-2xl ws-surface">
              <Grid2x2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Interactive Confidence Map
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Click any quadrant to inspect the exact questions, your submitted answer, and note-backed explanations.
              </p>
            </div>

            <div className="p-6 rounded-2xl ws-surface">
              <AlertOctagon className="w-5 h-5 text-red-500" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Persistent Blind Spot Tracker
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Confidently wrong answers stay tracked across repeated attempts so one lucky retry never erases a weak concept.
              </p>
            </div>

            <div className="p-6 rounded-2xl ws-surface">
              <Target className="w-5 h-5 text-blue-500" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Real Learning Analytics
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Five live charts covering weekly activity, accuracy over time, confidence calibration, and topic performance.
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 p-6 rounded-2xl ws-surface">
            <BookOpen className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
              Structured Notes Library
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Create, edit, search, and filter notes by subject and topic with live word counts and permanent storage.
            </p>
          </div>
          <div className="lg:col-span-4 p-6 rounded-2xl ws-surface">
            <Repeat className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
              Priority Revision Sessions
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Launch targeted practice queues where repeated mistakes and unreviewed blind spots rise to the front automatically.
            </p>
          </div>
          <div className="lg:col-span-4 p-6 rounded-2xl ws-surface">
            <ShieldCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
              Private Account Storage
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Hashed credentials, authenticated REST APIs, and isolated student records that persist across sessions.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Why WeakSpot Is Different */}
      <section className="border-y border-slate-200/80 dark:border-slate-800/70 bg-white dark:bg-[#111827]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
              Why WeakSpot Is Different
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              A raw quiz percentage tells you how many points you missed. It never tells you which beliefs misled you.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-4 px-6">Study Dimension</th>
                  <th className="py-4 px-6">Traditional Quiz Apps</th>
                  <th className="py-4 px-6 text-cyan-700 dark:text-cyan-400">WeakSpot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <tr>
                  <td className="py-4 px-6 font-medium text-slate-900 dark:text-white">Question source</td>
                  <td className="py-4 px-6 text-slate-600 dark:text-slate-400">Generic public question banks</td>
                  <td className="py-4 px-6 text-slate-900 dark:text-slate-100">Generated strictly from your own notes</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 font-medium text-slate-900 dark:text-white">Lucky guesses</td>
                  <td className="py-4 px-6 text-slate-600 dark:text-slate-400">Counted as full mastery</td>
                  <td className="py-4 px-6 text-slate-900 dark:text-slate-100">Flagged as May Be Luck for verification</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 font-medium text-slate-900 dark:text-white">Confident errors</td>
                  <td className="py-4 px-6 text-slate-600 dark:text-slate-400">Buried inside total score</td>
                  <td className="py-4 px-6 text-slate-900 dark:text-slate-100">Highlighted in Red and queued as Blind Spots</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 font-medium text-slate-900 dark:text-white">Revision tracking</td>
                  <td className="py-4 px-6 text-slate-600 dark:text-slate-400">Single attempt pass/fail</td>
                  <td className="py-4 px-6 text-slate-900 dark:text-slate-100">Mistake count &amp; streak tracked across retries</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. Confidence Map Explanation (Interactive Preview) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
              Inside the Confidence Map
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Click any quadrant below to preview how WeakSpot classifies each practice attempt using answer correctness and confidence.
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            Interactive sample preview
          </p>
        </div>

        <ConfidenceMapMatrix
          quadrants={PREVIEW_QUADRANTS}
          totalAttempts={30}
          interactive={true}
          initialSelected="BLIND_SPOT"
        />
      </section>

      {/* 6. FAQ */}
      <section className="border-t border-slate-200/80 dark:border-slate-800/70 bg-white dark:bg-[#111827]/40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white text-center">
            Frequently Asked Questions
          </h2>

          <div className="mt-10 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-cyan-500' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#111827] px-6 py-14 sm:px-12 text-center">
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white max-w-2xl mx-auto"
            style={{ textWrap: 'balance' }}
          >
            Find your blind spots before exam day does.
          </h2>
          <p className="mt-4 text-base text-slate-300 max-w-xl mx-auto">
            Create your free student account, paste your first set of notes, and see your real Confidence Map in minutes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-colors"
            >
              Create Student Account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 font-medium text-sm transition-colors"
            >
              Meet Team NEXOA
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
