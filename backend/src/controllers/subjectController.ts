import { Response, NextFunction } from 'express';
import { SubjectService } from '../services/subjectService';
import { createSubjectSchema, updateSubjectSchema } from '../validators/subjectValidators';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export class SubjectController {
  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const validatedData = createSubjectSchema.parse(req.body);
      const subject = await SubjectService.createSubject(userId, validatedData);

      res.status(201).json({
        success: true,
        message: 'Subject created successfully',
        data: subject,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const subjects = await SubjectService.getUserSubjects(userId);

      res.status(200).json({
        success: true,
        data: subjects,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;
      const subject = await SubjectService.getSubjectById(userId, id);

      res.status(200).json({
        success: true,
        data: subject,
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;
      const validatedData = updateSubjectSchema.parse(req.body);
      const updatedSubject = await SubjectService.updateSubject(userId, id, validatedData);

      res.status(200).json({
        success: true,
        message: 'Subject updated successfully',
        data: updatedSubject,
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;
      await SubjectService.deleteSubject(userId, id);

      res.status(200).json({
        success: true,
        message: 'Subject deleted successfully',
      });
    } catch (err) {
      next(err);
    }
  }
}
