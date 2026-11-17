import { prisma } from '../config/prisma';

export interface PerformanceDataPoint {
  date: string;
  averageScore: number;
  attemptsCount: number;
}

export interface SubjectMastery {
  subjectId: string;
  subjectName: string;
  colorCode: string;
  masteryScore: number;
  totalTopics: number;
  weakTopicsCount: number;
}

export interface WeakTopicItem {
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

export class AnalyticsService {
  /**
   * Retrieves high-level overview metrics for the user dashboard
   */
  static async getOverview(userId: string) {
    const [quizAttempts, topicProgresses, flashcards, subjects] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { userId },
        orderBy: { completedAt: 'desc' },
      }),
      prisma.topicProgress.findMany({
        where: { userId },
      }),
      prisma.flashcard.findMany({
        where: { set: { userId } },
        select: { repetitions: true, easinessFactor: true, nextReviewDate: true },
      }),
      prisma.subject.findMany({
        where: { userId },
        select: { id: true },
      }),
    ]);

    // Average Quiz Score
    const totalQuizAttempts = quizAttempts.length;
    const avgQuizScore =
      totalQuizAttempts > 0
        ? Number(
            (
              quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / totalQuizAttempts
            ).toFixed(1)
          )
        : 0;

    // Total Study Time (Seconds)
    const totalStudyTimeSec = quizAttempts.reduce((acc, q) => acc + (q.timeSpentSec || 0), 0);

    // Overall Topic Mastery Score (Average of all tracked topics)
    const overallMastery =
      topicProgresses.length > 0
        ? Number(
            (
              topicProgresses.reduce((acc, t) => acc + t.masteryScore, 0) /
              topicProgresses.length
            ).toFixed(1)
          )
        : avgQuizScore;

    // Flashcard Metrics
    const totalFlashcards = flashcards.length;
    const masteredFlashcards = flashcards.filter((f) => f.repetitions >= 3).length;
    const now = new Date();
    const dueFlashcards = flashcards.filter((f) => new Date(f.nextReviewDate) <= now).length;

    // Weak topics count (< 70% mastery)
    const weakTopicsCount = topicProgresses.filter((t) => t.masteryScore < 70).length;

    // Calculate Study Streak (consecutive days of activity)
    const streakDays = this.calculateStreak(quizAttempts.map((a) => a.completedAt));

    return {
      avgQuizScore,
      totalQuizAttempts,
      totalStudyTimeSec,
      overallMastery,
      totalSubjects: subjects.length,
      totalTopicsTracked: topicProgresses.length,
      weakTopicsCount,
      totalFlashcards,
      masteredFlashcards,
      dueFlashcards,
      streakDays,
    };
  }

  /**
   * Retrieves daily quiz performance trend over the last N days
   */
  static async getPerformanceHistory(userId: string, days = 30): Promise<PerformanceDataPoint[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const attempts = await prisma.quizAttempt.findMany({
      where: {
        userId,
        completedAt: { gte: startDate },
      },
      orderBy: { completedAt: 'asc' },
    });

    // Group by YYYY-MM-DD
    const grouped: Record<string, { totalPercent: number; count: number }> = {};

    attempts.forEach((attempt) => {
      const dateStr = attempt.completedAt.toISOString().split('T')[0];
      if (!grouped[dateStr]) {
        grouped[dateStr] = { totalPercent: 0, count: 0 };
      }
      grouped[dateStr].totalPercent += attempt.percentage;
      grouped[dateStr].count += 1;
    });

    const result: PerformanceDataPoint[] = Object.keys(grouped).map((date) => ({
      date,
      averageScore: Number((grouped[date].totalPercent / grouped[date].count).toFixed(1)),
      attemptsCount: grouped[date].count,
    }));

    return result;
  }

  /**
   * Retrieves mastery aggregated by subject
   */
  static async getSubjectMastery(userId: string): Promise<SubjectMastery[]> {
    const subjects = await prisma.subject.findMany({
      where: { userId },
      include: {
        topicProgress: true,
      },
    });

    return subjects.map((subj) => {
      const topics = subj.topicProgress;
      const totalTopics = topics.length;
      const masteryScore =
        totalTopics > 0
          ? Number(
              (topics.reduce((acc, t) => acc + t.masteryScore, 0) / totalTopics).toFixed(1)
            )
          : 0;
      const weakTopicsCount = topics.filter((t) => t.masteryScore < 70).length;

      return {
        subjectId: subj.id,
        subjectName: subj.name,
        colorCode: subj.colorCode,
        masteryScore,
        totalTopics,
        weakTopicsCount,
      };
    });
  }

  /**
   * Detects weak topics (< 70% mastery) and links recommended study materials
   */
  static async getWeakTopics(userId: string): Promise<WeakTopicItem[]> {
    const weakProgress = await prisma.topicProgress.findMany({
      where: {
        userId,
        masteryScore: { lt: 70 },
      },
      include: {
        subject: {
          include: {
            documents: {
              where: { status: 'COMPLETED' },
              select: { id: true, title: true, pageCount: true },
              take: 3,
            },
          },
        },
      },
      orderBy: { masteryScore: 'asc' },
    });

    return weakProgress.map((wp) => ({
      id: wp.id,
      subjectId: wp.subjectId,
      subjectName: wp.subject.name,
      colorCode: wp.subject.colorCode,
      topicName: wp.topicName,
      masteryScore: wp.masteryScore,
      totalAttempts: wp.totalAttempts,
      correctAnswers: wp.correctAnswers,
      recommendedDocs: wp.subject.documents.map((d) => ({
        id: d.id,
        title: d.title,
        pageCount: d.pageCount,
      })),
    }));
  }

  /**
   * Calculates consecutive days with study activity
   */
  private static calculateStreak(activityDates: Date[]): number {
    if (!activityDates || activityDates.length === 0) return 0;

    const uniqueDates = Array.from(
      new Set(activityDates.map((d) => new Date(d).toISOString().split('T')[0]))
    ).sort().reverse();

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Must have activity today or yesterday to have an active streak
    let currentIdx = 0;
    if (uniqueDates[0] === todayStr) {
      currentIdx = 0;
    } else if (uniqueDates[0] === yesterdayStr) {
      currentIdx = 0;
    } else {
      return 0;
    }

    let streak = 1;
    let expectedDate = new Date(uniqueDates[currentIdx]);

    for (let i = currentIdx + 1; i < uniqueDates.length; i++) {
      expectedDate.setDate(expectedDate.getDate() - 1);
      const expectedStr = expectedDate.toISOString().split('T')[0];

      if (uniqueDates[i] === expectedStr) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }
}
