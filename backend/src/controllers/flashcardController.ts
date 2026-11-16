import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { FlashcardService } from '../services/flashcardService';
import { z } from 'zod';

const generateFlashcardsSchema = z.object({
  subjectId: z.string().uuid(),
  documentId: z.string().uuid().optional(),
  title: z.string().optional(),
  topic: z.string().optional(),
  count: z.number().int().min(1).max(30).optional(),
});

const reviewFlashcardSchema = z.object({
  flashcardId: z.string().uuid(),
  rating: z.number().int().min(0).max(5),
});

export class FlashcardController {
  static async generate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const validated = generateFlashcardsSchema.parse(req.body);
      const set = await FlashcardService.generateFlashcardSet(req.user!.userId, validated);
      return res.status(201).json({
        success: true,
        message: 'Flashcards generated successfully',
        data: set,
      });
    } catch (err) {
      next(err);
    }
  }

  static async listSets(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const subjectId = req.query.subjectId as string | undefined;
      const sets = await FlashcardService.getFlashcardSets(req.user!.userId, subjectId);
      return res.json({
        success: true,
        data: sets,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getSetById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const set = await FlashcardService.getFlashcardSetById(
        req.user!.userId,
        req.params.id as string
      );
      return res.json({
        success: true,
        data: set,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getDueCards(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const setId = req.query.setId as string | undefined;
      const subjectId = req.query.subjectId as string | undefined;
      const cards = await FlashcardService.getDueCards(req.user!.userId, setId, subjectId);
      return res.json({
        success: true,
        data: cards,
      });
    } catch (err) {
      next(err);
    }
  }

  static async review(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const validated = reviewFlashcardSchema.parse(req.body);
      const updated = await FlashcardService.reviewFlashcard(req.user!.userId, validated);
      return res.json({
        success: true,
        message: 'Review recorded with SM-2 algorithm update',
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
}
