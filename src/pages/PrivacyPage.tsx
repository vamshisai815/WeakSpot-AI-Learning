import { PublicLayout } from '@/src/components/PublicLayout';

export function PrivacyPage() {
  return (
    <PublicLayout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Legal · Last updated December 2026
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            This Privacy Policy explains how WeakSpot (developed by Team NEXOA at Amity University Chhattisgarh) stores, processes, and protects your account information and study notes.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            1. Student Data Storage
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            When you create an account, WeakSpot stores your full name, email address, hashed password, theme preference, study notes, generated questions, practice sessions, attempt records, and blind spot tracking records. Every record is scoped strictly to your authenticated user identifier and is never shared with other students.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            2. Use of AI &amp; Notes Processing
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            When you click &ldquo;Generate Questions with AI&rdquo; or submit a short-answer response for evaluation, the relevant study note text or answer is sent securely from our backend server to Google&apos;s Gemini AI service for processing. Requests are configured to avoid unnecessary server-side prompt retention where supported. Do not submit sensitive personal identification documents, medical records, or confidential secrets inside study notes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            3. Account Security
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Passwords are salted and hashed with scrypt before storage — plaintext passwords are never saved. Authenticated sessions use signed tokens delivered via secure HTTP-only cookies. API keys for Google Gemini and database connections remain exclusively on the backend server.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            4. Data Deletion
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            You may delete individual study notes at any time from the My Notes page, which also removes their associated questions and blind spots. You may permanently delete your entire WeakSpot account and all associated learning data at any time from Settings.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            5. Responsible AI Limitations
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            While WeakSpot instructs Gemini to rely strictly on your supplied notes, automated question generation and short-answer grading can occasionally misinterpret ambiguous phrasing. Always cross-check critical academic definitions against your official course textbook or instructor guidance.
          </p>
        </section>
      </article>
    </PublicLayout>
  );
}
