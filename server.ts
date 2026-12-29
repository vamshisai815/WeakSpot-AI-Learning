import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  clearSessionCookie,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  createAttempt,
  createNote,
  createPracticeSession,
  createUser,
  deleteNote,
  deleteUserAccount,
  findUserByEmail,
  findUserById,
  getDatabaseEngine,
  getNoteById,
  getPracticeSession,
  getQuestionById,
  initDatabase,
  listAttempts,
  listBlindSpots,
  listNotes,
  listPracticeSessions,
  listQuestions,
  recordBlindSpotOutcome,
  saveQuestions,
  setBlindSpotReviewed,
  updateNote,
  updatePracticeSessionStats,
  updateUserPasswordHash,
  updateUserProfile,
} from './server/db.ts';
import { evaluateShortAnswer, generateQuestionsFromNotes } from './server/gemini.ts';
import {
  classifyConfidence,
  toPublicUser,
  type ConfidenceCategory,
  type ConfidenceLevel,
} from './server/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// ---------------- VALIDATION SCHEMAS ----------------

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

const noteSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(140),
  subject: z.string().trim().min(2, 'Subject is required.').max(80),
  topic: z.string().trim().min(2, 'Topic is required.').max(80),
  content: z.string().trim().min(10, 'Notes content must be at least 10 characters.').max(25000),
});

const generateQuestionsSchema = z.object({
  noteId: z.string().min(1),
  count: z.number().int().min(1).max(15).default(5),
  questionType: z.enum(['mcq', 'true_false', 'short_answer', 'mixed']).default('mcq'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
});

const startPracticeSchema = z.object({
  noteId: z.string().optional(),
  questionIds: z.array(z.string()).optional(),
  mode: z.enum(['note', 'blindspots', 'mixed']).default('note'),
  title: z.string().max(160).optional(),
  limit: z.number().int().min(1).max(30).optional(),
});

const submitAnswerSchema = z.object({
  sessionId: z.string().min(1),
  questionId: z.string().min(1),
  studentAnswer: z.string().trim().min(1, 'Please provide an answer.').max(2000),
  confidenceLevel: z.enum(['SURE', 'GUESSING']),
});

const completeSessionSchema = z.object({
  sessionId: z.string().min(1),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80).optional(),
  themePreference: z.enum(['dark', 'light']).optional(),
});

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters long.')
    .max(128),
});

function validateBody<T>(schema: z.ZodType<T>, body: unknown, res: Response): T | null {
  const result = schema.safeParse(body);
  if (!result.success) {
    const first = result.error.issues[0];
    res.status(400).json({ error: first?.message || 'Invalid request data.' });
    return null;
  }
  return result.data;
}

function asyncRoute(
  fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function checkDeterministicAnswer(
  questionType: string,
  correctAnswer: string,
  studentAnswer: string
): boolean {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  if (questionType === 'mcq' || questionType === 'true_false') {
    return norm(studentAnswer) === norm(correctAnswer);
  }
  return norm(studentAnswer) === norm(correctAnswer);
}

async function createApp() {
  const dbEngine = await initDatabase();
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again in a few minutes.' },
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'AI generation rate limit reached. Please wait a moment and retry.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: dbEngine });
  });

  // ---------------- AUTH ROUTES ----------------

  app.post(
    '/api/auth/register',
    authLimiter,
    asyncRoute(async (req, res) => {
      const data = validateBody(registerSchema, req.body, res);
      if (!data) return;

      const existing = await findUserByEmail(data.email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await hashPassword(data.password);
      const user = await createUser({
        name: data.name,
        email: data.email,
        passwordHash,
      });

      const token = signSessionToken(user.id);
      setSessionCookie(res, token);
      res.status(201).json({ user: toPublicUser(user), token });
    })
  );

  app.post(
    '/api/auth/login',
    authLimiter,
    asyncRoute(async (req, res) => {
      const data = validateBody(loginSchema, req.body, res);
      if (!data) return;

      const user = await findUserByEmail(data.email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const valid = await verifyPassword(data.password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signSessionToken(user.id);
      setSessionCookie(res, token);
      res.json({ user: toPublicUser(user), token });
    })
  );

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get(
    '/api/auth/me',
    requireAuth,
    asyncRoute(async (req, res) => {
      const user = await findUserById(req.userId!);
      if (!user) {
        clearSessionCookie(res);
        res.status(401).json({ error: 'Account not found.' });
        return;
      }
      res.json({ user: toPublicUser(user) });
    })
  );

  // ---------------- NOTES ROUTES ----------------

  app.get(
    '/api/notes',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const [notes, questions] = await Promise.all([
        listNotes(userId),
        listQuestions(userId),
      ]);

      const countByNote = new Map<string, number>();
      for (const q of questions) {
        countByNote.set(q.noteId, (countByNote.get(q.noteId) || 0) + 1);
      }

      const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
      const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
      const topic = typeof req.query.topic === 'string' ? req.query.topic.trim() : '';

      const filtered = notes
        .filter((n) => {
          if (subject && n.subject.toLowerCase() !== subject.toLowerCase()) return false;
          if (topic && n.topic.toLowerCase() !== topic.toLowerCase()) return false;
          if (search) {
            const hay = `${n.title} ${n.subject} ${n.topic} ${n.content}`.toLowerCase();
            if (!hay.includes(search)) return false;
          }
          return true;
        })
        .map((n) => ({
          ...n,
          questionCount: countByNote.get(n.id) || 0,
        }));

      const subjects = Array.from(new Set(notes.map((n) => n.subject))).sort();
      const topics = Array.from(new Set(notes.map((n) => n.topic))).sort();

      res.json({ notes: filtered, subjects, topics });
    })
  );

  app.post(
    '/api/notes',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(noteSchema, req.body, res);
      if (!data) return;
      const note = await createNote(req.userId!, data);
      res.status(201).json({ note: { ...note, questionCount: 0 } });
    })
  );

  app.get(
    '/api/notes/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const note = await getNoteById(req.userId!, req.params.id);
      if (!note) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      const questions = await listQuestions(req.userId!, { noteId: note.id });
      res.json({ note: { ...note, questionCount: questions.length }, questions });
    })
  );

  app.put(
    '/api/notes/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(noteSchema, req.body, res);
      if (!data) return;
      const updated = await updateNote(req.userId!, req.params.id, data);
      if (!updated) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      const questions = await listQuestions(req.userId!, { noteId: updated.id });
      res.json({ note: { ...updated, questionCount: questions.length } });
    })
  );

  app.delete(
    '/api/notes/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const deleted = await deleteNote(req.userId!, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/notes/:id/questions',
    requireAuth,
    asyncRoute(async (req, res) => {
      const note = await getNoteById(req.userId!, req.params.id);
      if (!note) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      const questions = await listQuestions(req.userId!, { noteId: note.id });
      res.json({ questions });
    })
  );

  // ---------------- AI ROUTES ----------------

  app.post(
    '/api/ai/generate-questions',
    requireAuth,
    aiLimiter,
    asyncRoute(async (req, res) => {
      const data = validateBody(generateQuestionsSchema, req.body, res);
      if (!data) return;

      const note = await getNoteById(req.userId!, data.noteId);
      if (!note) {
        res.status(404).json({ error: 'Selected note was not found.' });
        return;
      }

      const result = await generateQuestionsFromNotes({
        title: note.title,
        subject: note.subject,
        topic: note.topic,
        content: note.content,
        count: data.count,
        questionType: data.questionType,
        difficulty: data.difficulty,
      });

      if (!result.sufficient) {
        res.status(422).json({
          error:
            result.reason ||
            'Your notes do not contain enough detail to generate questions.',
          sufficient: false,
        });
        return;
      }

      const saved = await saveQuestions(req.userId!, note, result.questions);
      res.status(201).json({
        questions: saved,
        source: result.source,
        warning: result.warning,
      });
    })
  );

  app.post(
    '/api/ai/evaluate-answer',
    requireAuth,
    aiLimiter,
    asyncRoute(async (req, res) => {
      const schema = z.object({
        questionId: z.string().min(1),
        studentAnswer: z.string().trim().min(1).max(2000),
      });
      const data = validateBody(schema, req.body, res);
      if (!data) return;

      const question = await getQuestionById(req.userId!, data.questionId);
      if (!question) {
        res.status(404).json({ error: 'Question not found.' });
        return;
      }

      if (question.questionType === 'short_answer') {
        const evalRes = await evaluateShortAnswer({
          questionText: question.questionText,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          studentAnswer: data.studentAnswer,
        });
        res.json(evalRes);
        return;
      }

      const isCorrect = checkDeterministicAnswer(
        question.questionType,
        question.correctAnswer,
        data.studentAnswer
      );
      res.json({
        isCorrect,
        feedback: isCorrect
          ? 'Correct answer.'
          : `The correct answer is "${question.correctAnswer}".`,
        source: 'gemini',
      });
    })
  );

  // ---------------- PRACTICE ROUTES ----------------

  app.post(
    '/api/practice/start',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(startPracticeSchema, req.body, res);
      if (!data) return;

      const userId = req.userId!;
      const blindSpots = await listBlindSpots(userId);
      const blindSpotWeight = new Map<string, number>();
      for (const b of blindSpots) {
        // Prioritize unreviewed and repeated mistakes
        const score = (b.reviewed ? 1 : 10) + b.mistakeCount * 3 - b.correctStreak;
        blindSpotWeight.set(b.questionId, score);
      }

      let pool = await listQuestions(userId, {
        noteId: data.noteId,
        ids: data.questionIds && data.questionIds.length > 0 ? data.questionIds : undefined,
      });

      if (data.mode === 'blindspots') {
        const bsIds = new Set(blindSpots.map((b) => b.questionId));
        pool = pool.filter((q) => bsIds.has(q.id));
      }

      if (pool.length === 0) {
        res.status(400).json({
          error:
            data.mode === 'blindspots'
              ? 'No blind spot questions available to practice yet.'
              : 'No questions found for this selection. Generate questions from a note first.',
        });
        return;
      }

      // Prioritize previously missed blind spots first while preserving recency
      pool.sort((a, b) => {
        const wa = blindSpotWeight.get(a.id) || 0;
        const wb = blindSpotWeight.get(b.id) || 0;
        if (wb !== wa) return wb - wa;
        return b.createdAt.localeCompare(a.createdAt);
      });

      const selected = data.limit ? pool.slice(0, data.limit) : pool;
      let title = data.title?.trim();
      if (!title) {
        if (data.mode === 'blindspots') {
          title = 'Blind Spot Revision Session';
        } else if (data.noteId) {
          const note = await getNoteById(userId, data.noteId);
          title = note ? `${note.title} — Practice` : 'Note Practice Session';
        } else {
          title = 'Mixed Practice Session';
        }
      }

      const session = await createPracticeSession({
        userId,
        noteId: data.noteId || null,
        title,
        mode: data.mode,
        questionIds: selected.map((q) => q.id),
      });

      // Omit correctAnswer & explanation until submitted
      const sanitizedQuestions = selected.map((q) => ({
        id: q.id,
        noteId: q.noteId,
        subject: q.subject,
        topic: q.topic,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options,
        difficulty: q.difficulty,
        source: q.source,
        isBlindSpot: blindSpotWeight.has(q.id),
      }));

      res.status(201).json({ session, questions: sanitizedQuestions });
    })
  );

  app.get(
    '/api/practice/sessions/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const session = await getPracticeSession(userId, req.params.id);
      if (!session) {
        res.status(404).json({ error: 'Practice session not found.' });
        return;
      }

      const [questions, attempts, blindSpots] = await Promise.all([
        listQuestions(userId, { ids: session.questionIds }),
        listAttempts(userId, { sessionId: session.id }),
        listBlindSpots(userId),
      ]);

      const blindSpotIds = new Set(blindSpots.map((b) => b.questionId));
      const attemptByQuestion = new Map(attempts.map((a) => [a.questionId, a]));
      const questionMap = new Map(questions.map((q) => [q.id, q]));

      const orderedQuestions = session.questionIds
        .map((qid) => questionMap.get(qid))
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .map((q) => {
          const att = attemptByQuestion.get(q.id);
          return {
            id: q.id,
            noteId: q.noteId,
            subject: q.subject,
            topic: q.topic,
            questionText: q.questionText,
            questionType: q.questionType,
            options: q.options,
            difficulty: q.difficulty,
            source: q.source,
            isBlindSpot: blindSpotIds.has(q.id),
            attempt: att
              ? {
                  ...att,
                  correctAnswer: q.correctAnswer,
                  explanation: q.explanation,
                }
              : null,
          };
        });

      res.json({ session, questions: orderedQuestions, attempts });
    })
  );

  app.post(
    '/api/practice/submit',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(submitAnswerSchema, req.body, res);
      if (!data) return;

      const userId = req.userId!;
      const session = await getPracticeSession(userId, data.sessionId);
      if (!session) {
        res.status(404).json({ error: 'Practice session not found.' });
        return;
      }
      if (!session.questionIds.includes(data.questionId)) {
        res.status(400).json({ error: 'Question does not belong to this session.' });
        return;
      }

      const question = await getQuestionById(userId, data.questionId);
      if (!question) {
        res.status(404).json({ error: 'Question not found.' });
        return;
      }

      const existingAttempts = await listAttempts(userId, {
        sessionId: session.id,
        questionId: question.id,
      });
      if (existingAttempts.length > 0) {
        const prev = existingAttempts[0];
        res.json({
          attempt: prev,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          alreadySubmitted: true,
        });
        return;
      }

      let isCorrect = false;
      let feedback = '';
      if (question.questionType === 'short_answer') {
        const evalRes = await evaluateShortAnswer({
          questionText: question.questionText,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          studentAnswer: data.studentAnswer,
        });
        isCorrect = evalRes.isCorrect;
        feedback = evalRes.feedback;
      } else {
        isCorrect = checkDeterministicAnswer(
          question.questionType,
          question.correctAnswer,
          data.studentAnswer
        );
        feedback = isCorrect
          ? 'Your answer is correct.'
          : `Expected answer: "${question.correctAnswer}".`;
      }

      const confidenceLevel: ConfidenceLevel = data.confidenceLevel;
      const confidenceCategory = classifyConfidence(isCorrect, confidenceLevel);

      const attempt = await createAttempt({
        userId,
        sessionId: session.id,
        question,
        studentAnswer: data.studentAnswer,
        isCorrect,
        confidenceLevel,
        confidenceCategory,
        feedback,
      });

      const blindSpot = await recordBlindSpotOutcome({
        userId,
        question,
        studentAnswer: data.studentAnswer,
        isCorrect,
        confidenceCategory,
      });

      const allSessionAttempts = await listAttempts(userId, { sessionId: session.id });
      const score = allSessionAttempts.filter((a) => a.isCorrect).length;
      const blindSpotsFound = allSessionAttempts.filter(
        (a) => a.confidenceCategory === 'BLIND_SPOT'
      ).length;
      const answeredCount = allSessionAttempts.length;
      const completedAt =
        answeredCount >= session.totalQuestions
          ? new Date().toISOString()
          : session.completedAt;

      const updatedSession = await updatePracticeSessionStats(userId, session.id, {
        score,
        answeredCount,
        blindSpotsFound,
        completedAt,
      });

      res.status(201).json({
        attempt,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        blindSpotAdded: Boolean(blindSpot && confidenceCategory === 'BLIND_SPOT'),
        session: updatedSession,
      });
    })
  );

  app.post(
    '/api/practice/complete',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(completeSessionSchema, req.body, res);
      if (!data) return;

      const userId = req.userId!;
      const session = await getPracticeSession(userId, data.sessionId);
      if (!session) {
        res.status(404).json({ error: 'Practice session not found.' });
        return;
      }

      const updated = await updatePracticeSessionStats(userId, session.id, {
        completedAt: session.completedAt || new Date().toISOString(),
      });
      res.json({ session: updated });
    })
  );

  app.get(
    '/api/practice/history',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const [sessions, attempts] = await Promise.all([
        listPracticeSessions(userId),
        listAttempts(userId),
      ]);

      const attemptsBySession = new Map<string, typeof attempts>();
      for (const a of attempts) {
        const list = attemptsBySession.get(a.sessionId) || [];
        list.push(a);
        attemptsBySession.set(a.sessionId, list);
      }

      const enriched = sessions.map((s) => {
        const list = attemptsBySession.get(s.id) || [];
        const accuracy =
          s.answeredCount > 0 ? Math.round((s.score / s.answeredCount) * 100) : 0;
        const categories = {
          YOU_KNOW_IT: list.filter((a) => a.confidenceCategory === 'YOU_KNOW_IT').length,
          BLIND_SPOT: list.filter((a) => a.confidenceCategory === 'BLIND_SPOT').length,
          MAY_BE_LUCK: list.filter((a) => a.confidenceCategory === 'MAY_BE_LUCK').length,
          NEEDS_REVISION: list.filter((a) => a.confidenceCategory === 'NEEDS_REVISION').length,
        };
        return { ...s, accuracy, categories };
      });

      res.json({ sessions: enriched });
    })
  );

  // ---------------- BLIND SPOTS ROUTES ----------------

  app.get(
    '/api/blindspots',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const [blindSpots, questions, attempts] = await Promise.all([
        listBlindSpots(userId),
        listQuestions(userId),
        listAttempts(userId),
      ]);

      const qMap = new Map(questions.map((q) => [q.id, q]));
      const attemptsByQ = new Map<string, typeof attempts>();
      for (const a of attempts) {
        const list = attemptsByQ.get(a.questionId) || [];
        list.push(a);
        attemptsByQ.set(a.questionId, list);
      }

      const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
      const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
      const topic = typeof req.query.topic === 'string' ? req.query.topic.trim() : '';

      const items = blindSpots
        .map((b) => {
          const q = qMap.get(b.questionId);
          if (!q) return null;
          const history = attemptsByQ.get(b.questionId) || [];
          return {
            ...b,
            questionText: q.questionText,
            questionType: q.questionType,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            difficulty: q.difficulty,
            attemptCount: history.length,
            recentHistory: history.slice(0, 6).map((h) => ({
              id: h.id,
              studentAnswer: h.studentAnswer,
              isCorrect: h.isCorrect,
              confidenceLevel: h.confidenceLevel,
              confidenceCategory: h.confidenceCategory,
              attemptedAt: h.attemptedAt,
            })),
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .filter((item) => {
          if (subject && item.subject.toLowerCase() !== subject.toLowerCase()) return false;
          if (topic && item.topic.toLowerCase() !== topic.toLowerCase()) return false;
          if (search) {
            const hay =
              `${item.questionText} ${item.subject} ${item.topic} ${item.correctAnswer} ${item.lastWrongAnswer}`.toLowerCase();
            if (!hay.includes(search)) return false;
          }
          return true;
        });

      const subjects = Array.from(new Set(blindSpots.map((b) => b.subject))).sort();
      const topics = Array.from(new Set(blindSpots.map((b) => b.topic))).sort();

      res.json({ blindSpots: items, subjects, topics });
    })
  );

  app.put(
    '/api/blindspots/:id/reviewed',
    requireAuth,
    asyncRoute(async (req, res) => {
      const schema = z.object({ reviewed: z.boolean() });
      const data = validateBody(schema, req.body, res);
      if (!data) return;

      const updated = await setBlindSpotReviewed(req.userId!, req.params.id, data.reviewed);
      if (!updated) {
        res.status(404).json({ error: 'Blind spot record not found.' });
        return;
      }
      res.json({ blindSpot: updated });
    })
  );

  app.post(
    '/api/blindspots/practice',
    requireAuth,
    asyncRoute(async (req, res) => {
      const schema = z.object({
        blindSpotIds: z.array(z.string()).optional(),
      });
      const data = validateBody(schema, req.body || {}, res);
      if (!data) return;

      const userId = req.userId!;
      let blindSpots = await listBlindSpots(userId);
      if (data.blindSpotIds && data.blindSpotIds.length > 0) {
        const wanted = new Set(data.blindSpotIds);
        blindSpots = blindSpots.filter((b) => wanted.has(b.id));
      }

      if (blindSpots.length === 0) {
        res.status(400).json({ error: 'No blind spots found to practice.' });
        return;
      }

      const questionIds = blindSpots.map((b) => b.questionId);
      const session = await createPracticeSession({
        userId,
        noteId: null,
        title:
          blindSpots.length === 1
            ? `Blind Spot Retry: ${blindSpots[0].topic}`
            : `Blind Spot Revision (${blindSpots.length} questions)`,
        mode: 'blindspots',
        questionIds,
      });

      res.status(201).json({ session });
    })
  );

  // ---------------- ANALYTICS ROUTES ----------------

  app.get(
    '/api/analytics/dashboard',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const [notes, questions, sessions, attempts, blindSpots] = await Promise.all([
        listNotes(userId),
        listQuestions(userId),
        listPracticeSessions(userId),
        listAttempts(userId),
        listBlindSpots(userId),
      ]);

      const topicsStudied = new Set(notes.map((n) => n.topic)).size;
      const questionsAttempted = attempts.length;
      const correctAnswers = attempts.filter((a) => a.isCorrect).length;
      const blindSpotsFound = blindSpots.length;
      const practiceSessions = sessions.length;

      const confidenceOverview = {
        YOU_KNOW_IT: attempts.filter((a) => a.confidenceCategory === 'YOU_KNOW_IT').length,
        BLIND_SPOT: attempts.filter((a) => a.confidenceCategory === 'BLIND_SPOT').length,
        MAY_BE_LUCK: attempts.filter((a) => a.confidenceCategory === 'MAY_BE_LUCK').length,
        NEEDS_REVISION: attempts.filter((a) => a.confidenceCategory === 'NEEDS_REVISION').length,
      };

      // Weak topics ranked by blind spot & error rate
      const topicStats = new Map<
        string,
        { topic: string; subject: string; attempts: number; correct: number; blindSpots: number }
      >();
      for (const a of attempts) {
        const key = `${a.subject}::${a.topic}`;
        const cur = topicStats.get(key) || {
          topic: a.topic,
          subject: a.subject,
          attempts: 0,
          correct: 0,
          blindSpots: 0,
        };
        cur.attempts += 1;
        if (a.isCorrect) cur.correct += 1;
        if (a.confidenceCategory === 'BLIND_SPOT') cur.blindSpots += 1;
        topicStats.set(key, cur);
      }

      const weakTopics = Array.from(topicStats.values())
        .map((t) => ({
          ...t,
          accuracy: t.attempts > 0 ? Math.round((t.correct / t.attempts) * 100) : 0,
        }))
        .sort((a, b) => {
          if (b.blindSpots !== a.blindSpots) return b.blindSpots - a.blindSpots;
          return a.accuracy - b.accuracy;
        })
        .slice(0, 5);

      // Learning progress chart across last 7 sessions (chronological)
      const sessionChrono = [...sessions]
        .filter((s) => s.answeredCount > 0)
        .reverse()
        .slice(-8)
        .map((s, idx) => ({
          label: `S${idx + 1}`,
          title: s.title,
          accuracy: Math.round((s.score / s.answeredCount) * 100),
          blindSpots: s.blindSpotsFound,
          date: s.startedAt,
        }));

      // Recent activity items
      const recentActivity = [
        ...sessions.slice(0, 5).map((s) => ({
          id: `ses_${s.id}`,
          type: 'session' as const,
          title: s.title,
          detail:
            s.answeredCount > 0
              ? `${s.score}/${s.answeredCount} correct · ${s.blindSpotsFound} blind spot${s.blindSpotsFound === 1 ? '' : 's'}`
              : `${s.totalQuestions} questions queued`,
          timestamp: s.completedAt || s.startedAt,
          href: `/practice/${s.id}`,
        })),
        ...notes.slice(0, 4).map((n) => ({
          id: `note_${n.id}`,
          type: 'note' as const,
          title: `Note: ${n.title}`,
          detail: `${n.subject} · ${n.topic} · ${n.wordCount} words`,
          timestamp: n.updatedAt,
          href: `/notes`,
        })),
      ]
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .slice(0, 6);

      const continueLearning = sessions.find((s) => !s.completedAt) || null;
      const latestNote = notes[0] || null;

      res.json({
        stats: {
          topicsStudied,
          questionsAttempted,
          correctAnswers,
          blindSpotsFound,
          practiceSessions,
          notesCount: notes.length,
          savedQuestionsCount: questions.length,
        },
        confidenceOverview,
        weakTopics,
        learningProgress: sessionChrono,
        recentSessions: sessions.slice(0, 5).map((s) => ({
          ...s,
          accuracy: s.answeredCount > 0 ? Math.round((s.score / s.answeredCount) * 100) : 0,
        })),
        recentActivity,
        continueLearning,
        latestNote,
      });
    })
  );

  app.get(
    '/api/analytics/confidence-map',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const sessionId =
        typeof req.query.sessionId === 'string' && req.query.sessionId.trim()
          ? req.query.sessionId.trim()
          : undefined;

      const [attempts, questions] = await Promise.all([
        listAttempts(userId, sessionId ? { sessionId } : undefined),
        listQuestions(userId),
      ]);

      const qMap = new Map(questions.map((q) => [q.id, q]));
      const total = attempts.length;

      const makeQuadrant = (
        key: ConfidenceCategory,
        label: string,
        meaning: string,
        color: string
      ) => {
        const items = attempts
          .filter((a) => a.confidenceCategory === key)
          .map((a) => {
            const q = qMap.get(a.questionId);
            return {
              attemptId: a.id,
              questionId: a.questionId,
              sessionId: a.sessionId,
              questionText: q?.questionText || 'Question deleted',
              subject: a.subject,
              topic: a.topic,
              studentAnswer: a.studentAnswer,
              correctAnswer: q?.correctAnswer || '',
              explanation: q?.explanation || '',
              confidenceLevel: a.confidenceLevel,
              isCorrect: a.isCorrect,
              attemptedAt: a.attemptedAt,
            };
          });
        const relatedTopics = Array.from(new Set(items.map((i) => i.topic))).slice(0, 6);
        return {
          key,
          label,
          meaning,
          color,
          count: items.length,
          percentage: total > 0 ? Math.round((items.length / total) * 100) : 0,
          relatedTopics,
          items,
        };
      };

      res.json({
        totalAttempts: total,
        quadrants: [
          makeQuadrant(
            'YOU_KNOW_IT',
            'YOU KNOW IT',
            'You answered correctly and were confident.',
            'green'
          ),
          makeQuadrant(
            'BLIND_SPOT',
            'BLIND SPOT',
            'You were confident but answered incorrectly. Added to your Blind Spot List.',
            'red'
          ),
          makeQuadrant(
            'MAY_BE_LUCK',
            'MAY BE LUCK',
            'You answered correctly, but you were uncertain.',
            'yellow'
          ),
          makeQuadrant(
            'NEEDS_REVISION',
            'NEEDS REVISION',
            'You were uncertain and answered incorrectly.',
            'orange'
          ),
        ],
      });
    })
  );

  app.get(
    '/api/analytics/progress',
    requireAuth,
    asyncRoute(async (req, res) => {
      const userId = req.userId!;
      const [attempts, sessions, blindSpots] = await Promise.all([
        listAttempts(userId),
        listPracticeSessions(userId),
        listBlindSpots(userId),
      ]);

      const totalAttempts = attempts.length;
      const correctCount = attempts.filter((a) => a.isCorrect).length;
      const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;

      const sureAttempts = attempts.filter((a) => a.confidenceLevel === 'SURE');
      const sureCorrect = sureAttempts.filter((a) => a.isCorrect).length;
      const confidenceAccuracy =
        sureAttempts.length > 0 ? Math.round((sureCorrect / sureAttempts.length) * 100) : 0;

      // 1. Weekly Learning Activity (last 7 days)
      const weeklyActivity: Array<{ day: string; attempts: number; correct: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const next = new Date(d);
        next.setDate(d.getDate() + 1);
        const dayAttempts = attempts.filter((a) => {
          const ts = new Date(a.attemptedAt).getTime();
          return ts >= d.getTime() && ts < next.getTime();
        });
        weeklyActivity.push({
          day: d.toLocaleDateString('en-US', { weekday: 'short' }),
          attempts: dayAttempts.length,
          correct: dayAttempts.filter((a) => a.isCorrect).length,
        });
      }

      // 2. Accuracy Over Time (chronological by completed/attempted session)
      const accuracyOverTime = [...sessions]
        .filter((s) => s.answeredCount > 0)
        .reverse()
        .slice(-12)
        .map((s, idx) => ({
          session: `S${idx + 1}`,
          title: s.title,
          accuracy: Math.round((s.score / s.answeredCount) * 100),
          date: new Date(s.startedAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          }),
        }));

      // 3. Confidence vs Correctness
      const confidenceVsCorrectness = [
        {
          name: 'Sure + Right',
          count: attempts.filter((a) => a.confidenceCategory === 'YOU_KNOW_IT').length,
          color: '#10B981',
        },
        {
          name: 'Sure + Wrong',
          count: attempts.filter((a) => a.confidenceCategory === 'BLIND_SPOT').length,
          color: '#EF4444',
        },
        {
          name: 'Guess + Right',
          count: attempts.filter((a) => a.confidenceCategory === 'MAY_BE_LUCK').length,
          color: '#EAB308',
        },
        {
          name: 'Guess + Wrong',
          count: attempts.filter((a) => a.confidenceCategory === 'NEEDS_REVISION').length,
          color: '#F97316',
        },
      ];

      // 4. Subject-wise & Topic-wise Performance
      const subjectMap = new Map<
        string,
        { subject: string; attempts: number; correct: number; blindSpots: number }
      >();
      const topicMap = new Map<
        string,
        { topic: string; subject: string; attempts: number; correct: number; blindSpots: number }
      >();

      for (const a of attempts) {
        const s = subjectMap.get(a.subject) || {
          subject: a.subject,
          attempts: 0,
          correct: 0,
          blindSpots: 0,
        };
        s.attempts += 1;
        if (a.isCorrect) s.correct += 1;
        if (a.confidenceCategory === 'BLIND_SPOT') s.blindSpots += 1;
        subjectMap.set(a.subject, s);

        const tKey = `${a.subject}::${a.topic}`;
        const t = topicMap.get(tKey) || {
          topic: a.topic,
          subject: a.subject,
          attempts: 0,
          correct: 0,
          blindSpots: 0,
        };
        t.attempts += 1;
        if (a.isCorrect) t.correct += 1;
        if (a.confidenceCategory === 'BLIND_SPOT') t.blindSpots += 1;
        topicMap.set(tKey, t);
      }

      const subjectPerformance = Array.from(subjectMap.values()).map((s) => ({
        ...s,
        accuracy: Math.round((s.correct / s.attempts) * 100),
      }));

      const topicPerformance = Array.from(topicMap.values())
        .map((t) => ({
          ...t,
          accuracy: Math.round((t.correct / t.attempts) * 100),
        }))
        .sort((a, b) => b.attempts - a.attempts)
        .slice(0, 10);

      // 5. Blind Spot Improvement (reviewed & streak progress per session)
      const blindSpotImprovement = [...sessions]
        .filter((s) => s.answeredCount > 0)
        .reverse()
        .slice(-10)
        .map((s, idx) => ({
          session: `S${idx + 1}`,
          blindSpots: s.blindSpotsFound,
          accuracy: Math.round((s.score / s.answeredCount) * 100),
        }));

      const reviewedBlindSpots = blindSpots.filter((b) => b.reviewed).length;
      const improvingBlindSpots = blindSpots.filter((b) => b.correctStreak >= 1).length;

      res.json({
        summary: {
          totalAttempts,
          correctCount,
          accuracy,
          confidenceAccuracy,
          blindSpotCount: blindSpots.length,
          reviewedBlindSpots,
          improvingBlindSpots,
          sessionsCompleted: sessions.filter((s) => s.completedAt).length,
        },
        weeklyActivity,
        accuracyOverTime,
        confidenceVsCorrectness,
        subjectPerformance,
        topicPerformance,
        blindSpotImprovement,
      });
    })
  );

  // ---------------- SETTINGS ROUTES ----------------

  app.put(
    '/api/users/profile',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(updateProfileSchema, req.body, res);
      if (!data) return;
      const updated = await updateUserProfile(req.userId!, data);
      if (!updated) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({ user: toPublicUser(updated) });
    })
  );

  app.put(
    '/api/users/password',
    requireAuth,
    asyncRoute(async (req, res) => {
      const data = validateBody(updatePasswordSchema, req.body, res);
      if (!data) return;

      const user = await findUserById(req.userId!);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const valid = await verifyPassword(data.currentPassword, user.passwordHash);
      if (!valid) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }

      const nextHash = await hashPassword(data.newPassword);
      await updateUserPasswordHash(user.id, nextHash);
      res.json({ ok: true });
    })
  );

  app.delete(
    '/api/users/account',
    requireAuth,
    asyncRoute(async (req, res) => {
      await deleteUserAccount(req.userId!);
      clearSessionCookie(res);
      res.json({ ok: true });
    })
  );

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[WeakSpot Server Error]:', err);
    if (res.headersSent) return;
    const message =
      err instanceof Error ? err.message : 'An unexpected server error occurred.';
    res.status(500).json({ error: message });
  });

  // ---------------- VITE / STATIC SERVING ----------------

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WeakSpot server running on http://localhost:${PORT} (${dbEngine})`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start WeakSpot server:', err);
  process.exit(1);
});
