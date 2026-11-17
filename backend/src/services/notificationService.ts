import { prisma } from '../config/prisma';
import { NotificationType } from '@prisma/client';

export interface CreateNotificationInput {
  title: string;
  message: string;
  type: NotificationType;
  metadata?: Record<string, any>;
}

export class NotificationService {
  /**
   * Retrieves all notifications for a user along with unread count
   */
  static async getNotifications(userId: string) {
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return {
      notifications,
      unreadCount,
    };
  }

  /**
   * Marks a single notification as read
   */
  static async markAsRead(userId: string, notificationId: string) {
    return prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
  }

  /**
   * Marks all notifications as read for a user
   */
  static async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  /**
   * Creates a notification for a user
   */
  static async createNotification(userId: string, input: CreateNotificationInput) {
    return prisma.notification.create({
      data: {
        userId,
        title: input.title,
        message: input.message,
        type: input.type,
        metadata: input.metadata || {},
      },
    });
  }

  /**
   * Automatically generates smart recommendations based on weak topics and due flashcards
   */
  static async checkAndGenerateRecommendations(userId: string) {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    // 1. Check for weak topics
    const weakTopics = await prisma.topicProgress.findMany({
      where: {
        userId,
        masteryScore: { lt: 70 },
      },
      include: { subject: true },
    });

    for (const wt of weakTopics) {
      // Check if we already alerted about this topic in the past 24 hours
      const existingAlert = await prisma.notification.findFirst({
        where: {
          userId,
          type: NotificationType.RECOMMENDATION,
          createdAt: { gte: oneDayAgo },
          message: { contains: wt.topicName },
        },
      });

      if (!existingAlert) {
        await this.createNotification(userId, {
          title: `Focus Area: ${wt.topicName}`,
          message: `Your mastery in "${wt.topicName}" (${wt.subject.name}) is at ${wt.masteryScore}%. We recommend reviewing your lecture notes and taking a targeted practice quiz.`,
          type: NotificationType.RECOMMENDATION,
          metadata: {
            subjectId: wt.subjectId,
            topicName: wt.topicName,
            actionUrl: `/quizzes?subjectId=${wt.subjectId}&topic=${encodeURIComponent(wt.topicName)}`,
          },
        });
      }
    }

    // 2. Check for due flashcards
    const dueCount = await prisma.flashcard.count({
      where: {
        set: { userId },
        nextReviewDate: { lte: new Date() },
      },
    });

    if (dueCount > 0) {
      const existingDueAlert = await prisma.notification.findFirst({
        where: {
          userId,
          type: NotificationType.QUIZ_READY,
          createdAt: { gte: oneDayAgo },
          title: { contains: 'Spaced Repetition' },
        },
      });

      if (!existingDueAlert) {
        await this.createNotification(userId, {
          title: 'Spaced Repetition Reviews Due',
          message: `You have ${dueCount} flashcard${dueCount > 1 ? 's' : ''} scheduled for review today according to the SM-2 algorithm.`,
          type: NotificationType.QUIZ_READY,
          metadata: {
            dueCount,
            actionUrl: '/flashcards',
          },
        });
      }
    }
  }
}
