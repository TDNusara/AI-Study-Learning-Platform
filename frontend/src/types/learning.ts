export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER';

export interface QuizOption {
  id: string;
  optionText: string;
  isCorrect?: boolean;
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  questionType: QuestionType;
  questionText: string;
  explanation?: string;
  orderNumber: number;
  options: QuizOption[];
}

export interface QuizAttemptAnswer {
  id: string;
  questionId: string;
  selectedOption: string | null;
  isCorrect: boolean;
  pointsAwarded: number;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  maxScore: number;
  percentage: number;
  timeSpentSec: number;
  completedAt: string;
  answers?: QuizAttemptAnswer[];
  quiz?: Quiz;
}

export interface Quiz {
  id: string;
  userId: string;
  subjectId: string;
  documentId?: string | null;
  title: string;
  topic: string;
  difficulty: Difficulty;
  totalQuestions: number;
  createdAt: string;
  subject?: { id: string; name: string; colorCode: string };
  document?: { id: string; title: string } | null;
  questions?: QuizQuestion[];
  attempts?: { id: string; score: number; maxScore: number; percentage: number; completedAt: string }[];
}

export interface GenerateQuizParams {
  subjectId: string;
  documentId?: string;
  topic?: string;
  difficulty?: Difficulty;
  questionCount?: number;
  questionTypes?: QuestionType[];
}

export interface Flashcard {
  id: string;
  setId: string;
  front: string;
  back: string;
  hint?: string | null;
  easinessFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewedAt?: string | null;
  createdAt: string;
}

export interface FlashcardSetSummary {
  id: string;
  title: string;
  description?: string;
  subject: { id: string; name: string; colorCode: string };
  document?: { id: string; title: string } | null;
  totalCards: number;
  dueCount: number;
  masteredCount: number;
  createdAt: string;
}

export interface FlashcardSetDetail {
  id: string;
  userId: string;
  subjectId: string;
  documentId?: string | null;
  title: string;
  description?: string | null;
  createdAt: string;
  subject: { id: string; name: string; colorCode: string };
  document?: { id: string; title: string } | null;
  flashcards: Flashcard[];
}

export interface GenerateFlashcardsParams {
  subjectId: string;
  documentId?: string;
  title?: string;
  topic?: string;
  count?: number;
}
