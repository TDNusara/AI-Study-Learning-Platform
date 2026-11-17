export interface AnalyticsOverview {
  avgQuizScore: number;
  totalQuizAttempts: number;
  totalStudyTimeSec: number;
  overallMastery: number;
  totalSubjects: number;
  totalTopicsTracked: number;
  weakTopicsCount: number;
  totalFlashcards: number;
  masteredFlashcards: number;
  dueFlashcards: number;
  streakDays: number;
}

export interface PerformanceHistoryPoint {
  date: string;
  averageScore: number;
  attemptsCount: number;
}

export interface SubjectMasteryItem {
  subjectId: string;
  subjectName: string;
  colorCode: string;
  masteryScore: number;
  totalTopics: number;
  weakTopicsCount: number;
}

export interface WeakTopic {
  id: string;
  subjectId: string;
  subjectName: string;
  colorCode: string;
  topicName: string;
  masteryScore: number;
  totalAttempts: number;
  correctAnswers: number;
  recommendedDocs: {
    id: string;
    title: string;
    pageCount: number;
  }[];
}

export type NotificationType =
  | 'DOCUMENT_PROCESSED'
  | 'DOCUMENT_FAILED'
  | 'QUIZ_READY'
  | 'RECOMMENDATION'
  | 'SYSTEM_ALERT';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
}
