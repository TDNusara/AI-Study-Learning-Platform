import { prisma } from '../config/prisma';
import { CreateSubjectInput, UpdateSubjectInput } from '../validators/subjectValidators';
import { AppError } from '../middleware/errorHandler';

export class SubjectService {
  static async createSubject(userId: string, data: CreateSubjectInput) {
    return prisma.subject.create({
      data: {
        userId,
        name: data.name,
        description: data.description || null,
        colorCode: data.colorCode || '#3B82F6',
      },
      include: {
        _count: {
          select: {
            documents: true,
            quizzes: true,
            flashcardSets: true,
          },
        },
      },
    });
  }

  static async getUserSubjects(userId: string) {
    return prisma.subject.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            documents: true,
            quizzes: true,
            flashcardSets: true,
          },
        },
      },
    });
  }

  static async getSubjectById(userId: string, subjectId: string) {
    const subject = await prisma.subject.findFirst({
      where: { id: subjectId, userId },
      include: {
        documents: {
          select: {
            id: true,
            title: true,
            fileName: true,
            fileType: true,
            fileSizeBytes: true,
            status: true,
            pageCount: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        quizzes: {
          select: {
            id: true,
            title: true,
            topic: true,
            difficulty: true,
            totalQuestions: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        flashcardSets: {
          select: {
            id: true,
            title: true,
            description: true,
            _count: { select: { flashcards: true } },
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            documents: true,
            quizzes: true,
            flashcardSets: true,
          },
        },
      },
    });

    if (!subject) {
      const error: AppError = new Error('Subject not found or access denied');
      error.statusCode = 404;
      throw error;
    }

    return subject;
  }

  static async updateSubject(userId: string, subjectId: string, data: UpdateSubjectInput) {
    // Verify subject ownership
    await this.getSubjectById(userId, subjectId);

    return prisma.subject.update({
      where: { id: subjectId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.colorCode ? { colorCode: data.colorCode } : {}),
      },
      include: {
        _count: {
          select: {
            documents: true,
            quizzes: true,
            flashcardSets: true,
          },
        },
      },
    });
  }

  static async deleteSubject(userId: string, subjectId: string) {
    // Verify subject ownership
    await this.getSubjectById(userId, subjectId);

    await prisma.subject.delete({
      where: { id: subjectId },
    });

    return { id: subjectId };
  }
}
