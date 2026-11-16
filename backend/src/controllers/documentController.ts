import { Response, NextFunction } from 'express';
import { DocumentService } from '../services/documentService';
import { uploadDocumentSchema } from '../validators/documentValidators';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AppError } from '../middleware/errorHandler';

export class DocumentController {
  static async upload(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;

      if (!req.file) {
        const error: AppError = new Error('No file uploaded. Please attach a valid document.');
        error.statusCode = 400;
        throw error;
      }

      const { subjectId, title } = uploadDocumentSchema.parse(req.body);

      const document = await DocumentService.uploadDocument(userId, subjectId, title, req.file);

      res.status(201).json({
        success: true,
        message: 'Document uploaded successfully',
        data: document,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const subjectId = req.query.subjectId as string | undefined;

      const documents = await DocumentService.getUserDocuments(userId, subjectId);

      res.status(200).json({
        success: true,
        data: documents,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;

      const document = await DocumentService.getDocumentById(userId, id);

      res.status(200).json({
        success: true,
        data: document,
      });
    } catch (err) {
      next(err);
    }
  }

  static async download(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;

      const { stream, fileName, fileSizeBytes } = await DocumentService.downloadDocument(userId, id);

      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
      res.setHeader('Content-Type', 'application/octet-stream');
      if (fileSizeBytes) {
        res.setHeader('Content-Length', fileSizeBytes);
      }

      stream.pipe(res);
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;

      await DocumentService.deleteDocument(userId, id);

      res.status(200).json({
        success: true,
        message: 'Document deleted successfully',
      });
    } catch (err) {
      next(err);
    }
  }

  static async process(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;

      // Verify ownership
      await DocumentService.getDocumentById(userId, id);

      const { IngestionService } = await import('../services/ingestionService');
      await IngestionService.processDocument(id);

      res.status(200).json({
        success: true,
        message: 'Document processed and vectorized successfully',
      });
    } catch (err) {
      next(err);
    }
  }
}
