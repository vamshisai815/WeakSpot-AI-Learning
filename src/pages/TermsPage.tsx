import { PublicLayout } from '@/src/components/PublicLayout';

export function TermsPage() {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Legal · Last updated December 2026
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            Terms and Conditions
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            These Terms govern your use of WeakSpot, created by Team NEXOA at Amity University Chhattisgarh.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            1. Educational Purpose
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            WeakSpot is a self-assessment and revision tool designed to help students identify gaps in understanding. It does not guarantee specific examination grades or replace formal academic instruction.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            2. User Content &amp; Notes
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            You retain ownership of the study notes you upload or write in WeakSpot. You agree to submit only content you have permission to use for personal study and acknowledge that submitted notes are processed by Google&apos;s Gemini AI service when you request question generation or answer grading.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            3. Acceptable Use
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            You agree not to attempt unauthorized access to other student accounts, abuse AI rate limits, or upload unlawful, harmful, or malicious content.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            4. AI Accuracy &amp; Fallback Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            AI-generated and fallback-extracted questions are provided &ldquo;as is&rdquo; as study aids. Whenever the upstream AI service is unavailable, WeakSpot clearly labels fallback-generated items so you can judge their suitability and retry later.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            5. Account Termination
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            You may stop using WeakSpot and delete your account and associated records at any time from the Settings page.
          </p>
        </section>
      </article>
    </PublicLayout>
  );
}
