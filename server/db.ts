import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import {
  AttemptModel,
  BlindSpotModel,
  NoteModel,
  PracticeSessionModel,
  QuestionModel,
  UserModel,
} from './mongoModels.ts';
import type {
  AttemptRecord,
  BlindSpotRecord,
  ConfidenceCategory,
  ConfidenceLevel,
  Difficulty,
  NoteRecord,
  PracticeSessionRecord,
  QuestionRecord,
  QuestionType,
  UserRecord,
} from './types.ts';
import { countWords } from './types.ts';

interface LocalDatabase {
  users: UserRecord[];
  notes: NoteRecord[];
  questions: QuestionRecord[];
  sessions: PracticeSessionRecord[];
  attempts: AttemptRecord[];
  blindSpots: BlindSpotRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'weakspot-db.json');

let useMongo = false;
let localDb: LocalDatabase = {
  users: [],
  notes: [],
  questions: [],
  sessions: [],
  attempts: [],
  blindSpots: [],
};
let writeQueue: Promise<void> = Promise.resolve();
let initialized = false;

function stripMongoId<T>(doc: Record<string, unknown> | null): T | null {
  if (!doc) return null;
  const copy = { ...doc };
  delete copy._id;
  delete copy.__v;
  return copy as unknown as T;
}

function stripMongoIds<T>(docs: Array<Record<string, unknown>>): T[] {
  return docs.map((d) => stripMongoId<T>(d)!).filter(Boolean);
}

async function persistLocalDb(): Promise<void> {
  const payload = JSON.stringify(localDb, null, 2);
  writeQueue = writeQueue
    .then(async () => {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
      await fs.writeFile(tmpFile, payload, 'utf8');
      await fs.rename(tmpFile, DB_FILE);
    })
    .catch((err) => {
      console.error('[WeakSpot DB] Failed to persist local database:', err);
    });
  return writeQueue;
}

export async function initDatabase(): Promise<'mongodb' | 'local'> {
  if (initialized) return useMongo ? 'mongodb' : 'local';
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 6000 });
      useMongo = true;
      initialized = true;
      console.log('[WeakSpot DB] Connected to MongoDB Atlas.');
      return 'mongodb';
    } catch (err) {
      console.warn(
        '[WeakSpot DB] MongoDB connection failed, falling back to local file database:',
        err instanceof Error ? err.message : err
      );
    }
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    localDb = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      blindSpots: Array.isArray(parsed.blindSpots) ? parsed.blindSpots : [],
    };
  } catch {
    localDb = {
      users: [],
      notes: [],
      questions: [],
      sessions: [],
      attempts: [],
      blindSpots: [],
    };
    await persistLocalDb();
  }

  initialized = true;
  console.log('[WeakSpot DB] Using durable local database store.');
  return 'local';
}

export function getDatabaseEngine(): 'mongodb' | 'local' {
  return useMongo ? 'mongodb' : 'local';
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

// ---------------- USERS ----------------

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (useMongo) {
    const doc = await UserModel.findOne({ email: normalized }).lean();
    return stripMongoId<UserRecord>(doc as Record<string, unknown> | null);
  }
  return localDb.users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  if (useMongo) {
    const doc = await UserModel.findOne({ id }).lean();
    return stripMongoId<UserRecord>(doc as Record<string, unknown> | null);
  }
  return localDb.users.find((u) => u.id === id) || null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const record: UserRecord = {
    id: newId('usr'),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: input.passwordHash,
    themePreference: 'dark',
    createdAt: new Date().toISOString(),
  };
  if (useMongo) {
    await UserModel.create(record);
    return record;
  }
  localDb.users.push(record);
  await persistLocalDb();
  return record;
}

export async function updateUserProfile(
  userId: string,
  patch: { name?: string; themePreference?: 'dark' | 'light' }
): Promise<UserRecord | null> {
  if (useMongo) {
    const updateObj: Record<string, unknown> = {};
    if (patch.name !== undefined) updateObj.name = patch.name.trim();
    if (patch.themePreference !== undefined) updateObj.themePreference = patch.themePreference;
    const doc = await UserModel.findOneAndUpdate(
      { id: userId },
      { $set: updateObj },
      { new: true }
    ).lean();
    return stripMongoId<UserRecord>(doc as Record<string, unknown> | null);
  }
  const user = localDb.users.find((u) => u.id === userId);
  if (!user) return null;
  if (patch.name !== undefined) user.name = patch.name.trim();
  if (patch.themePreference !== undefined) user.themePreference = patch.themePreference;
  await persistLocalDb();
  return user;
}

export async function updateUserPasswordHash(
  userId: string,
  passwordHash: string
): Promise<boolean> {
  if (useMongo) {
    const res = await UserModel.updateOne({ id: userId }, { $set: { passwordHash } });
    return res.matchedCount > 0;
  }
  const user = localDb.users.find((u) => u.id === userId);
  if (!user) return false;
  user.passwordHash = passwordHash;
  await persistLocalDb();
  return true;
}

export async function deleteUserAccount(userId: string): Promise<boolean> {
  if (useMongo) {
    await Promise.all([
      NoteModel.deleteMany({ userId }),
      QuestionModel.deleteMany({ userId }),
      PracticeSessionModel.deleteMany({ userId }),
      AttemptModel.deleteMany({ userId }),
      BlindSpotModel.deleteMany({ userId }),
      UserModel.deleteOne({ id: userId }),
    ]);
    return true;
  }
  const before = localDb.users.length;
  localDb.users = localDb.users.filter((u) => u.id !== userId);
  localDb.notes = localDb.notes.filter((n) => n.userId !== userId);
  localDb.questions = localDb.questions.filter((q) => q.userId !== userId);
  localDb.sessions = localDb.sessions.filter((s) => s.userId !== userId);
  localDb.attempts = localDb.attempts.filter((a) => a.userId !== userId);
  localDb.blindSpots = localDb.blindSpots.filter((b) => b.userId !== userId);
  await persistLocalDb();
  return localDb.users.length < before;
}

// ---------------- NOTES ----------------

export async function listNotes(userId: string): Promise<NoteRecord[]> {
  if (useMongo) {
    const docs = await NoteModel.find({ userId }).sort({ updatedAt: -1 }).lean();
    return stripMongoIds<NoteRecord>(docs as Array<Record<string, unknown>>);
  }
  return localDb.notes
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getNoteById(userId: string, noteId: string): Promise<NoteRecord | null> {
  if (useMongo) {
    const doc = await NoteModel.findOne({ id: noteId, userId }).lean();
    return stripMongoId<NoteRecord>(doc as Record<string, unknown> | null);
  }
  return localDb.notes.find((n) => n.id === noteId && n.userId === userId) || null;
}

export async function createNote(
  userId: string,
  input: { title: string; subject: string; topic: string; content: string }
): Promise<NoteRecord> {
  const now = new Date().toISOString();
  const record: NoteRecord = {
    id: newId('note'),
    userId,
    title: input.title.trim(),
    subject: input.subject.trim(),
    topic: input.topic.trim(),
    content: input.content.trim(),
    wordCount: countWords(input.content),
    createdAt: now,
    updatedAt: now,
  };
  if (useMongo) {
    await NoteModel.create(record);
    return record;
  }
  localDb.notes.push(record);
  await persistLocalDb();
  return record;
}

export async function updateNote(
  userId: string,
  noteId: string,
  patch: { title: string; subject: string; topic: string; content: string }
): Promise<NoteRecord | null> {
  const updatedAt = new Date().toISOString();
  const wordCount = countWords(patch.content);
  if (useMongo) {
    const doc = await NoteModel.findOneAndUpdate(
      { id: noteId, userId },
      {
        $set: {
          title: patch.title.trim(),
          subject: patch.subject.trim(),
          topic: patch.topic.trim(),
          content: patch.content.trim(),
          wordCount,
          updatedAt,
        },
      },
      { new: true }
    ).lean();
    return stripMongoId<NoteRecord>(doc as Record<string, unknown> | null);
  }
  const note = localDb.notes.find((n) => n.id === noteId && n.userId === userId);
  if (!note) return null;
  note.title = patch.title.trim();
  note.subject = patch.subject.trim();
  note.topic = patch.topic.trim();
  note.content = patch.content.trim();
  note.wordCount = wordCount;
  note.updatedAt = updatedAt;
  await persistLocalDb();
  return note;
}

export async function deleteNote(userId: string, noteId: string): Promise<boolean> {
  if (useMongo) {
    const res = await NoteModel.deleteOne({ id: noteId, userId });
    if (res.deletedCount > 0) {
      await Promise.all([
        QuestionModel.deleteMany({ userId, noteId }),
        BlindSpotModel.deleteMany({ userId, noteId }),
      ]);
      return true;
    }
    return false;
  }
  const idx = localDb.notes.findIndex((n) => n.id === noteId && n.userId === userId);
  if (idx === -1) return false;
  localDb.notes.splice(idx, 1);
  localDb.questions = localDb.questions.filter(
    (q) => !(q.userId === userId && q.noteId === noteId)
  );
  localDb.blindSpots = localDb.blindSpots.filter(
    (b) => !(b.userId === userId && b.noteId === noteId)
  );
  await persistLocalDb();
  return true;
}

// ---------------- QUESTIONS ----------------

export async function saveQuestions(
  userId: string,
  note: NoteRecord,
  items: Array<{
    questionText: string;
    questionType: QuestionType;
    options: string[];
    correctAnswer: string;
    explanation: string;
    topic: string;
    difficulty: Difficulty;
    source: 'gemini' | 'fallback';
  }>
): Promise<QuestionRecord[]> {
  const now = new Date().toISOString();
  const records: QuestionRecord[] = items.map((item) => ({
    id: newId('qst'),
    userId,
    noteId: note.id,
    subject: note.subject,
    topic: item.topic || note.topic,
    questionText: item.questionText,
    questionType: item.questionType,
    options: item.options,
    correctAnswer: item.correctAnswer,
    explanation: item.explanation,
    difficulty: item.difficulty,
    source: item.source,
    createdAt: now,
  }));
  if (useMongo) {
    if (records.length > 0) {
      await QuestionModel.insertMany(records);
    }
    return records;
  }
  localDb.questions.push(...records);
  await persistLocalDb();
  return records;
}

export async function listQuestions(
  userId: string,
  filter?: { noteId?: string; ids?: string[] }
): Promise<QuestionRecord[]> {
  if (useMongo) {
    const query: Record<string, unknown> = { userId };
    if (filter?.noteId) query.noteId = filter.noteId;
    if (filter?.ids) query.id = { $in: filter.ids };
    const docs = await QuestionModel.find(query).sort({ createdAt: -1 }).lean();
    return stripMongoIds<QuestionRecord>(docs as Array<Record<string, unknown>>);
  }
  return localDb.questions
    .filter((q) => {
      if (q.userId !== userId) return false;
      if (filter?.noteId && q.noteId !== filter.noteId) return false;
      if (filter?.ids && !filter.ids.includes(q.id)) return false;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getQuestionById(
  userId: string,
  questionId: string
): Promise<QuestionRecord | null> {
  if (useMongo) {
    const doc = await QuestionModel.findOne({ id: questionId, userId }).lean();
    return stripMongoId<QuestionRecord>(doc as Record<string, unknown> | null);
  }
  return localDb.questions.find((q) => q.id === questionId && q.userId === userId) || null;
}

// ---------------- PRACTICE SESSIONS ----------------

export async function createPracticeSession(input: {
  userId: string;
  noteId: string | null;
  title: string;
  mode: 'note' | 'blindspots' | 'mixed';
  questionIds: string[];
}): Promise<PracticeSessionRecord> {
  const record: PracticeSessionRecord = {
    id: newId('ses'),
    userId: input.userId,
    noteId: input.noteId,
    title: input.title,
    mode: input.mode,
    questionIds: input.questionIds,
    score: 0,
    totalQuestions: input.questionIds.length,
    answeredCount: 0,
    blindSpotsFound: 0,
    startedAt: new Date().toISOString(),
    completedAt: null,
  };
  if (useMongo) {
    await PracticeSessionModel.create(record);
    return record;
  }
  localDb.sessions.push(record);
  await persistLocalDb();
  return record;
}

export async function getPracticeSession(
  userId: string,
  sessionId: string
): Promise<PracticeSessionRecord | null> {
  if (useMongo) {
    const doc = await PracticeSessionModel.findOne({ id: sessionId, userId }).lean();
    return stripMongoId<PracticeSessionRecord>(doc as Record<string, unknown> | null);
  }
  return localDb.sessions.find((s) => s.id === sessionId && s.userId === userId) || null;
}

export async function listPracticeSessions(userId: string): Promise<PracticeSessionRecord[]> {
  if (useMongo) {
    const docs = await PracticeSessionModel.find({ userId }).sort({ startedAt: -1 }).lean();
    return stripMongoIds<PracticeSessionRecord>(docs as Array<Record<string, unknown>>);
  }
  return localDb.sessions
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export async function updatePracticeSessionStats(
  userId: string,
  sessionId: string,
  patch: Partial<
    Pick<
      PracticeSessionRecord,
      'score' | 'answeredCount' | 'blindSpotsFound' | 'completedAt'
    >
  >
): Promise<PracticeSessionRecord | null> {
  if (useMongo) {
    const doc = await PracticeSessionModel.findOneAndUpdate(
      { id: sessionId, userId },
      { $set: patch },
      { new: true }
    ).lean();
    return stripMongoId<PracticeSessionRecord>(doc as Record<string, unknown> | null);
  }
  const session = localDb.sessions.find((s) => s.id === sessionId && s.userId === userId);
  if (!session) return null;
  Object.assign(session, patch);
  await persistLocalDb();
  return session;
}

// ---------------- ATTEMPTS ----------------

export async function createAttempt(input: {
  userId: string;
  sessionId: string;
  question: QuestionRecord;
  studentAnswer: string;
  isCorrect: boolean;
  confidenceLevel: ConfidenceLevel;
  confidenceCategory: ConfidenceCategory;
  feedback: string;
}): Promise<AttemptRecord> {
  const record: AttemptRecord = {
    id: newId('att'),
    userId: input.userId,
    sessionId: input.sessionId,
    questionId: input.question.id,
    noteId: input.question.noteId,
    subject: input.question.subject,
    topic: input.question.topic,
    studentAnswer: input.studentAnswer,
    isCorrect: input.isCorrect,
    confidenceLevel: input.confidenceLevel,
    confidenceCategory: input.confidenceCategory,
    feedback: input.feedback,
    attemptedAt: new Date().toISOString(),
  };
  if (useMongo) {
    await AttemptModel.create(record);
    return record;
  }
  localDb.attempts.push(record);
  await persistLocalDb();
  return record;
}

export async function listAttempts(
  userId: string,
  filter?: { sessionId?: string; questionId?: string; category?: ConfidenceCategory }
): Promise<AttemptRecord[]> {
  if (useMongo) {
    const query: Record<string, unknown> = { userId };
    if (filter?.sessionId) query.sessionId = filter.sessionId;
    if (filter?.questionId) query.questionId = filter.questionId;
    if (filter?.category) query.confidenceCategory = filter.category;
    const docs = await AttemptModel.find(query).sort({ attemptedAt: -1 }).lean();
    return stripMongoIds<AttemptRecord>(docs as Array<Record<string, unknown>>);
  }
  return localDb.attempts
    .filter((a) => {
      if (a.userId !== userId) return false;
      if (filter?.sessionId && a.sessionId !== filter.sessionId) return false;
      if (filter?.questionId && a.questionId !== filter.questionId) return false;
      if (filter?.category && a.confidenceCategory !== filter.category) return false;
      return true;
    })
    .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));
}

// ---------------- BLIND SPOTS ----------------

export async function recordBlindSpotOutcome(input: {
  userId: string;
  question: QuestionRecord;
  studentAnswer: string;
  isCorrect: boolean;
  confidenceCategory: ConfidenceCategory;
}): Promise<BlindSpotRecord | null> {
  const { userId, question, studentAnswer, isCorrect, confidenceCategory } = input;
  const now = new Date().toISOString();

  if (useMongo) {
    const existing = stripMongoId<BlindSpotRecord>(
      (await BlindSpotModel.findOne({ userId, questionId: question.id }).lean()) as Record<
        string,
        unknown
      > | null
    );
    if (existing) {
      if (isCorrect) {
        const updated = stripMongoId<BlindSpotRecord>(
          (await BlindSpotModel.findOneAndUpdate(
            { id: existing.id, userId },
            {
              $set: {
                correctStreak: existing.correctStreak + 1,
                lastAttemptedAt: now,
              },
            },
            { new: true }
          ).lean()) as Record<string, unknown> | null
        );
        return updated;
      } else {
        const updated = stripMongoId<BlindSpotRecord>(
          (await BlindSpotModel.findOneAndUpdate(
            { id: existing.id, userId },
            {
              $set: {
                lastWrongAnswer: studentAnswer,
                mistakeCount: existing.mistakeCount + 1,
                correctStreak: 0,
                reviewed: false,
                lastAttemptedAt: now,
              },
            },
            { new: true }
          ).lean()) as Record<string, unknown> | null
        );
        return updated;
      }
    }
    if (confidenceCategory === 'BLIND_SPOT') {
      const record: BlindSpotRecord = {
        id: newId('bls'),
        userId,
        questionId: question.id,
        noteId: question.noteId,
        subject: question.subject,
        topic: question.topic,
        lastWrongAnswer: studentAnswer,
        mistakeCount: 1,
        correctStreak: 0,
        reviewed: false,
        identifiedAt: now,
        lastAttemptedAt: now,
      };
      await BlindSpotModel.create(record);
      return record;
    }
    return null;
  }

  const existing = localDb.blindSpots.find(
    (b) => b.userId === userId && b.questionId === question.id
  );
  if (existing) {
    if (isCorrect) {
      existing.correctStreak += 1;
      existing.lastAttemptedAt = now;
    } else {
      existing.lastWrongAnswer = studentAnswer;
      existing.mistakeCount += 1;
      existing.correctStreak = 0;
      existing.reviewed = false;
      existing.lastAttemptedAt = now;
    }
    await persistLocalDb();
    return existing;
  }

  if (confidenceCategory === 'BLIND_SPOT') {
    const record: BlindSpotRecord = {
      id: newId('bls'),
      userId,
      questionId: question.id,
      noteId: question.noteId,
      subject: question.subject,
      topic: question.topic,
      lastWrongAnswer: studentAnswer,
      mistakeCount: 1,
      correctStreak: 0,
      reviewed: false,
      identifiedAt: now,
      lastAttemptedAt: now,
    };
    localDb.blindSpots.push(record);
    await persistLocalDb();
    return record;
  }
  return null;
}

export async function listBlindSpots(userId: string): Promise<BlindSpotRecord[]> {
  if (useMongo) {
    const docs = await BlindSpotModel.find({ userId })
      .sort({ reviewed: 1, mistakeCount: -1, lastAttemptedAt: -1 })
      .lean();
    return stripMongoIds<BlindSpotRecord>(docs as Array<Record<string, unknown>>);
  }
  return localDb.blindSpots
    .filter((b) => b.userId === userId)
    .sort((a, b) => {
      if (a.reviewed !== b.reviewed) return a.reviewed ? 1 : -1;
      if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount;
      return b.lastAttemptedAt.localeCompare(a.lastAttemptedAt);
    });
}

export async function setBlindSpotReviewed(
  userId: string,
  blindSpotId: string,
  reviewed: boolean
): Promise<BlindSpotRecord | null> {
  if (useMongo) {
    const doc = await BlindSpotModel.findOneAndUpdate(
      { id: blindSpotId, userId },
      { $set: { reviewed } },
      { new: true }
    ).lean();
    return stripMongoId<BlindSpotRecord>(doc as Record<string, unknown> | null);
  }
  const item = localDb.blindSpots.find(
    (b) => b.id === blindSpotId && b.userId === userId
  );
  if (!item) return null;
  item.reviewed = reviewed;
  await persistLocalDb();
  return item;
}
