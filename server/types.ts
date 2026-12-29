export type QuestionType = 'mcq' | 'true_false' | 'short_answer';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ConfidenceLevel = 'SURE' | 'GUESSING';
export type ConfidenceCategory =
  | 'YOU_KNOW_IT'
  | 'BLIND_SPOT'
  | 'MAY_BE_LUCK'
  | 'NEEDS_REVISION';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  themePreference: 'dark' | 'light';
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  themePreference: 'dark' | 'light';
  createdAt: string;
}

export interface NoteRecord {
  id: string;
  userId: string;
  title: string;
  subject: string;
  topic: string;
  content: string;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionRecord {
  id: string;
  userId: string;
  noteId: string;
  subject: string;
  topic: string;
  questionText: string;
  questionType: QuestionType;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: Difficulty;
  source: 'gemini' | 'fallback';
  createdAt: string;
}

export interface PracticeSessionRecord {
  id: string;
  userId: string;
  noteId: string | null;
  title: string;
  mode: 'note' | 'blindspots' | 'mixed';
  questionIds: string[];
  score: number;
  totalQuestions: number;
  answeredCount: number;
  blindSpotsFound: number;
  startedAt: string;
  completedAt: string | null;
}

export interface AttemptRecord {
  id: string;
  userId: string;
  sessionId: string;
  questionId: string;
  noteId: string;
  subject: string;
  topic: string;
  studentAnswer: string;
  isCorrect: boolean;
  confidenceLevel: ConfidenceLevel;
  confidenceCategory: ConfidenceCategory;
  feedback: string;
  attemptedAt: string;
}

export interface BlindSpotRecord {
  id: string;
  userId: string;
  questionId: string;
  noteId: string;
  subject: string;
  topic: string;
  lastWrongAnswer: string;
  mistakeCount: number;
  correctStreak: number;
  reviewed: boolean;
  identifiedAt: string;
  lastAttemptedAt: string;
}

export function classifyConfidence(
  isCorrect: boolean,
  confidenceLevel: ConfidenceLevel
): ConfidenceCategory {
  if (confidenceLevel === 'SURE' && isCorrect) return 'YOU_KNOW_IT';
  if (confidenceLevel === 'SURE' && !isCorrect) return 'BLIND_SPOT';
  if (confidenceLevel === 'GUESSING' && isCorrect) return 'MAY_BE_LUCK';
  return 'NEEDS_REVISION';
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    themePreference: user.themePreference || 'dark',
    createdAt: user.createdAt,
  };
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
