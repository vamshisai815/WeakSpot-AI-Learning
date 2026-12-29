export type QuestionType = 'mcq' | 'true_false' | 'short_answer';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ConfidenceLevel = 'SURE' | 'GUESSING';
export type ConfidenceCategory =
  | 'YOU_KNOW_IT'
  | 'BLIND_SPOT'
  | 'MAY_BE_LUCK'
  | 'NEEDS_REVISION';

export interface User {
  id: string;
  name: string;
  email: string;
  themePreference: 'dark' | 'light';
  createdAt: string;
}

export interface Note {
  id: string;
  userId: string;
  title: string;
  subject: string;
  topic: string;
  content: string;
  wordCount: number;
  questionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  noteId: string;
  subject: string;
  topic: string;
  questionText: string;
  questionType: QuestionType;
  options: string[];
  correctAnswer?: string;
  explanation?: string;
  difficulty: Difficulty;
  source: 'gemini' | 'fallback';
  isBlindSpot?: boolean;
  createdAt?: string;
  attempt?: AttemptWithAnswer | null;
}

export interface Attempt {
  id: string;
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

export interface AttemptWithAnswer extends Attempt {
  correctAnswer: string;
  explanation: string;
}

export interface PracticeSession {
  id: string;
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
  accuracy?: number;
  categories?: Record<ConfidenceCategory, number>;
}

export interface BlindSpotItem {
  id: string;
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
  questionText: string;
  questionType: QuestionType;
  correctAnswer: string;
  explanation: string;
  difficulty: Difficulty;
  attemptCount: number;
  recentHistory: Array<{
    id: string;
    studentAnswer: string;
    isCorrect: boolean;
    confidenceLevel: ConfidenceLevel;
    confidenceCategory: ConfidenceCategory;
    attemptedAt: string;
  }>;
}

export interface QuadrantData {
  key: ConfidenceCategory;
  label: string;
  meaning: string;
  color: string;
  count: number;
  percentage: number;
  relatedTopics: string[];
  items: Array<{
    attemptId: string;
    questionId: string;
    sessionId: string;
    questionText: string;
    subject: string;
    topic: string;
    studentAnswer: string;
    correctAnswer: string;
    explanation: string;
    confidenceLevel: ConfidenceLevel;
    isCorrect: boolean;
    attemptedAt: string;
  }>;
}

export interface DashboardData {
  stats: {
    topicsStudied: number;
    questionsAttempted: number;
    correctAnswers: number;
    blindSpotsFound: number;
    practiceSessions: number;
    notesCount: number;
    savedQuestionsCount: number;
  };
  confidenceOverview: Record<ConfidenceCategory, number>;
  weakTopics: Array<{
    topic: string;
    subject: string;
    attempts: number;
    correct: number;
    blindSpots: number;
    accuracy: number;
  }>;
  learningProgress: Array<{
    label: string;
    title: string;
    accuracy: number;
    blindSpots: number;
    date: string;
  }>;
  recentSessions: PracticeSession[];
  recentActivity: Array<{
    id: string;
    type: 'session' | 'note';
    title: string;
    detail: string;
    timestamp: string;
    href: string;
  }>;
  continueLearning: PracticeSession | null;
  latestNote: Note | null;
}

export interface ProgressAnalytics {
  summary: {
    totalAttempts: number;
    correctCount: number;
    accuracy: number;
    confidenceAccuracy: number;
    blindSpotCount: number;
    reviewedBlindSpots: number;
    improvingBlindSpots: number;
    sessionsCompleted: number;
  };
  weeklyActivity: Array<{ day: string; attempts: number; correct: number }>;
  accuracyOverTime: Array<{
    session: string;
    title: string;
    accuracy: number;
    date: string;
  }>;
  confidenceVsCorrectness: Array<{ name: string; count: number; color: string }>;
  subjectPerformance: Array<{
    subject: string;
    attempts: number;
    correct: number;
    blindSpots: number;
    accuracy: number;
  }>;
  topicPerformance: Array<{
    topic: string;
    subject: string;
    attempts: number;
    correct: number;
    blindSpots: number;
    accuracy: number;
  }>;
  blindSpotImprovement: Array<{
    session: string;
    blindSpots: number;
    accuracy: number;
  }>;
}
