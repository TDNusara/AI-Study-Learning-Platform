import path from 'path';
import { prisma } from '../config/prisma';
import { getStorageService } from './storageService';
import { AppError } from '../middleware/errorHandler';

export class DocumentService {
  private static storage = getStorageService();

  static async uploadDocument(
    userId: string,
    subjectId: string,
    title: string | undefined,
    file: Express.Multer.File
  ) {
    // 1. Verify subject exists and belongs to the user
    const subject = await prisma.subject.findFirst({
      where: { id: subjectId, userId },
    });

    if (!subject) {
      const error: AppError = new Error('Subject not found or access denied');
      error.statusCode = 404;
      throw error;
    }

    // 2. Derive file details
    const originalName = file.originalname;
    const documentTitle = title || path.parse(originalName).name;
    const ext = path.extname(originalName).toLowerCase().replace('.', '');
    const fileSize = file.size || file.buffer?.length || 0;

    // 3. Persist file via Storage Service (Local / S3)
    const { fileKey, fileUrl } = await this.storage.uploadFile(file);

    // 4. Create document record in database
    const document = await prisma.document.create({
      data: {
        userId,
        subjectId,
        title: documentTitle,
        fileName: originalName,
        fileKey,
        fileUrl,
        fileType: ext,
        fileSizeBytes: fileSize,
        status: 'PENDING',
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
      },
    });

    // 5. Asynchronously trigger text extraction & embedding in background
    import('./ingestionService').then(({ IngestionService }) => {
      IngestionService.processDocument(document.id).catch((err) => {
        console.error(`Background ingestion error for ${document.id}:`, err);
      });
    });

    return document;
  }

  static async getUserDocuments(userId: string, subjectId?: string) {
    return prisma.document.findMany({
      where: {
        userId,
        ...(subjectId ? { subjectId } : {}),
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
        _count: {
          select: {
            chunks: true,
            quizzes: true,
            flashcardSets: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getDocumentById(userId: string, documentId: string) {
    const document = await prisma.document.findFirst({
      where: { id: documentId, userId },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
        _count: {
          select: {
            chunks: true,
            quizzes: true,
            flashcardSets: true,
            summaries: true,
          },
        },
      },
    });

    if (!document) {
      const error: AppError = new Error('Document not found or access denied');
      error.statusCode = 404;
      throw error;
    }

    return document;
  }

  static async downloadDocument(userId: string, documentId: string) {
    const document = await this.getDocumentById(userId, documentId);
    const stream = await this.storage.getFileStream(document.fileKey);

    return {
      stream,
      fileName: document.fileName,
      fileType: document.fileType,
      fileSizeBytes: document.fileSizeBytes,
    };
  }

  static async deleteDocument(userId: string, documentId: string) {
    const document = await this.getDocumentById(userId, documentId);

    // 1. Delete physical file from storage
    try {
      await this.storage.deleteFile(document.fileKey);
    } catch (err) {
      console.warn(`Failed to delete storage file: ${document.fileKey}`, err);
    }

    // 2. Cascade delete database records
    await prisma.document.delete({
      where: { id: documentId },
    });

    return { id: documentId };
  }
}
