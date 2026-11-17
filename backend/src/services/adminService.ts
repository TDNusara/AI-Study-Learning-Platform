import { prisma } from '../config/prisma';
import { Role, DocumentStatus } from '@prisma/client';
import { IngestionService } from './ingestionService';

export class AdminService {
  /**
   * Retrieves platform-wide system and learning telemetry metrics
   */
  static async getPlatformMetrics() {
    const [
      totalUsers,
      studentCount,
      adminCount,
      totalSubjects,
      totalDocuments,
      completedDocs,
      failedDocs,
      totalChunks,
      storageSum,
      totalQuizzes,
      totalQuizAttempts,
      totalFlashcardSets,
      totalFlashcards,
      totalFlashcardReviews,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.STUDENT } }),
      prisma.user.count({ where: { role: Role.ADMIN } }),
      prisma.subject.count(),
      prisma.document.count(),
      prisma.document.count({ where: { status: DocumentStatus.COMPLETED } }),
      prisma.document.count({ where: { status: DocumentStatus.FAILED } }),
      prisma.documentChunk.count(),
      prisma.document.aggregate({
        _sum: { fileSizeBytes: true },
      }),
      prisma.quiz.count(),
      prisma.quizAttempt.count(),
      prisma.flashcardSet.count(),
      prisma.flashcard.count(),
      prisma.flashcardReview.count(),
    ]);

    const storageSizeBytes = storageSum._sum.fileSizeBytes || 0;
    const storageSizeMB = Number((storageSizeBytes / (1024 * 1024)).toFixed(2));

    return {
      users: {
        total: totalUsers,
        students: studentCount,
        admins: adminCount,
      },
      content: {
        subjects: totalSubjects,
        documents: totalDocuments,
        completedDocs,
        failedDocs,
        chunks: totalChunks,
        storageSizeBytes,
        storageSizeMB,
      },
      learning: {
        quizzes: totalQuizzes,
        quizAttempts: totalQuizAttempts,
        flashcardSets: totalFlashcardSets,
        flashcards: totalFlashcards,
        flashcardReviews: totalFlashcardReviews,
      },
      system: {
        status: 'HEALTHY',
        database: 'PostgreSQL 18 (Connected)',
        vectorStore: 'In-Database Float[] Embeddings',
      },
    };
  }

  /**
   * Retrieves paginated list of all users with study statistics
   */
  static async getUsers(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          avatarUrl: true,
          isVerified: true,
          createdAt: true,
          _count: {
            select: {
              subjects: true,
              documents: true,
              quizzes: true,
              quizAttempts: true,
              flashcardSets: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Updates user role between STUDENT and ADMIN
   */
  static async updateUserRole(userId: string, role: Role) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { role },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });
  }

  /**
   * Deletes a user account and cascades all study assets
   */
  static async deleteUser(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }

    await prisma.user.delete({ where: { id: userId } });
    return { success: true, message: `User ${user.email} successfully removed` };
  }

  /**
   * Retrieves all documents across users with ingestion status
   */
  static async getAllDocuments(page = 1, limit = 20, status?: DocumentStatus) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          subject: { select: { id: true, name: true, colorCode: true } },
          _count: { select: { chunks: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.document.count({ where }),
    ]);

    return {
      documents,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Reindexes a document (re-runs text extraction and chunk embedding)
   */
  static async reindexDocument(documentId: string) {
    const doc = await prisma.document.findUnique({ where: { id: documentId } });
    if (!doc) {
      throw new Error('Document not found');
    }

    return IngestionService.processDocument(doc.id);
  }
}
