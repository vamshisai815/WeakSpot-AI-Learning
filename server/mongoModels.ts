import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    themePreference: { type: String, enum: ['dark', 'light'], default: 'dark' },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const NoteSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, index: true },
    topic: { type: String, required: true, trim: true, index: true },
    content: { type: String, required: true },
    wordCount: { type: Number, required: true, default: 0 },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);
NoteSchema.index({ userId: 1, updatedAt: -1 });

const QuestionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    noteId: { type: String, required: true, index: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true, index: true },
    questionText: { type: String, required: true },
    questionType: { type: String, enum: ['mcq', 'true_false', 'short_answer'], required: true },
    options: { type: [String], default: [] },
    correctAnswer: { type: String, required: true },
    explanation: { type: String, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
    source: { type: String, enum: ['gemini', 'fallback'], default: 'gemini' },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);
QuestionSchema.index({ userId: 1, noteId: 1 });

const PracticeSessionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    noteId: { type: String, default: null },
    title: { type: String, required: true },
    mode: { type: String, enum: ['note', 'blindspots', 'mixed'], default: 'note' },
    questionIds: { type: [String], default: [] },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    answeredCount: { type: Number, default: 0 },
    blindSpotsFound: { type: Number, default: 0 },
    startedAt: { type: String, required: true },
    completedAt: { type: String, default: null },
  },
  { versionKey: false }
);
PracticeSessionSchema.index({ userId: 1, startedAt: -1 });

const AttemptSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    sessionId: { type: String, required: true, index: true },
    questionId: { type: String, required: true, index: true },
    noteId: { type: String, required: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true },
    studentAnswer: { type: String, required: true },
    isCorrect: { type: Boolean, required: true },
    confidenceLevel: { type: String, enum: ['SURE', 'GUESSING'], required: true },
    confidenceCategory: {
      type: String,
      enum: ['YOU_KNOW_IT', 'BLIND_SPOT', 'MAY_BE_LUCK', 'NEEDS_REVISION'],
      required: true,
      index: true,
    },
    feedback: { type: String, default: '' },
    attemptedAt: { type: String, required: true },
  },
  { versionKey: false }
);
AttemptSchema.index({ userId: 1, attemptedAt: -1 });

const BlindSpotSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    questionId: { type: String, required: true, index: true },
    noteId: { type: String, required: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true, index: true },
    lastWrongAnswer: { type: String, default: '' },
    mistakeCount: { type: Number, default: 1 },
    correctStreak: { type: Number, default: 0 },
    reviewed: { type: Boolean, default: false },
    identifiedAt: { type: String, required: true },
    lastAttemptedAt: { type: String, required: true },
  },
  { versionKey: false }
);
BlindSpotSchema.index({ userId: 1, questionId: 1 }, { unique: true });

export const UserModel = mongoose.models.WeakSpotUser || mongoose.model('WeakSpotUser', UserSchema);
export const NoteModel = mongoose.models.WeakSpotNote || mongoose.model('WeakSpotNote', NoteSchema);
export const QuestionModel = mongoose.models.WeakSpotQuestion || mongoose.model('WeakSpotQuestion', QuestionSchema);
export const PracticeSessionModel =
  mongoose.models.WeakSpotPracticeSession || mongoose.model('WeakSpotPracticeSession', PracticeSessionSchema);
export const AttemptModel = mongoose.models.WeakSpotAttempt || mongoose.model('WeakSpotAttempt', AttemptSchema);
export const BlindSpotModel = mongoose.models.WeakSpotBlindSpot || mongoose.model('WeakSpotBlindSpot', BlindSpotSchema);
