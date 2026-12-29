import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Mail } from 'lucide-react';
import { PublicLayout } from '@/src/components/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-3xl">
          <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400">
            About WeakSpot · Team NEXOA
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-950 dark:text-white">
            Find the blind spot before the exam does.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            WeakSpot is an AI-powered educational platform designed to solve one of the most overlooked problems in student preparation: the illusion of competence created by rereading familiar notes.
          </p>
        </div>

        <div className="mt-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[16/7] bg-[#0B1120]">
          <img
            src="/src/assets/images/about_team_nexoa_1798562249087.jpg"
            alt="Students collaborating in a modern university innovation workspace"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl ws-surface">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              The Problem
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Students repeatedly review notes they already recognize while leaving subtle misconceptions untested. Ordinary quizzes report scores without distinguishing lucky guesses from genuine understanding.
            </p>
          </div>
          <div className="p-6 rounded-2xl ws-surface">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Our Solution
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              WeakSpot generates grounded questions strictly from each student&apos;s own study notes and asks them to declare SURE or GUESSING before revealing the outcome.
            </p>
          </div>
          <div className="p-6 rounded-2xl ws-surface">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              The Confidence Map
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every attempt maps into one of four actionable quadrants: You Know It, Blind Spot, May Be Luck, or Needs Revision. Blind Spots stay prioritized across repeated practice sessions.
            </p>
          </div>
        </div>

        {/* Team NEXOA */}
        <div className="mt-20 pt-12 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                Team NEXOA
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 inline-flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-cyan-500" />
                Amity University Chhattisgarh
              </p>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Try WeakSpot
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl ws-surface">
              <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                Team NEXOA · Creator
              </p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                T Vamshi Sai
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Product architecture, full-stack systems engineering, AI pipeline design, and Confidence Map analytics at Amity University Chhattisgarh.
              </p>
            </div>

            <div className="p-6 rounded-2xl ws-surface">
              <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                Team NEXOA · Creator
              </p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Farheen Akhtar
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Learning experience design, product strategy, user research, and interface craftsmanship at Amity University Chhattisgarh.
              </p>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div
          id="contact"
          className="mt-16 p-8 rounded-2xl ws-surface flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Contact Team NEXOA
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Questions about WeakSpot, academic collaborations, or feedback on the Confidence Map?
            </p>
          </div>
          <a
            href="mailto:nexoa.weakspot@gmail.com"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Mail className="w-4 h-4 text-cyan-500" />
            nexoa.weakspot@gmail.com
          </a>
        </div>
      </section>
    </PublicLayout>
  );
}
