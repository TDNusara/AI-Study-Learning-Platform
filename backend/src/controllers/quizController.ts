import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { QuizService } from '../services/quizService';
import { z } from 'zod';

const generateQuizSchema = z.object({
  subjectId: z.string().uuid(),
  documentId: z.string().uuid().optional(),
  topic: z.string().optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  questionCount: z.number().int().min(1).max(20).optional(),
  questionTypes: z.array(z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER'])).optional(),
});

const submitAttemptSchema = z.object({
  timeSpentSec: z.number().int().min(0).default(0),
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      selectedOption: z.string().optional(),
    })
  ),
});

export class QuizController {
  static async generate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const validated = generateQuizSchema.parse(req.body);
      const quiz = await QuizService.generateQuiz(req.user!.userId, validated as any);
      return res.status(201).json({
        success: true,
        message: 'Quiz generated successfully',
        data: quiz,
      });
    } catch (err) {
      next(err);
    }
  }

  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const subjectId = req.query.subjectId as string | undefined;
      const quizzes = await QuizService.getQuizzes(req.user!.userId, subjectId);
      return res.json({
        success: true,
        data: quizzes,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const quiz = await QuizService.getQuizById(req.user!.userId, req.params.id as string);
      return res.json({
        success: true,
        data: quiz,
      });
    } catch (err) {
      next(err);
    }
  }

  static async submitAttempt(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const validated = submitAttemptSchema.parse(req.body);
      const result = await QuizService.submitQuizAttempt(
        req.user!.userId,
        req.params.id as string,
        validated
      );
      return res.status(201).json({
        success: true,
        message: 'Quiz submitted and graded successfully',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getAttempt(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const attempt = await QuizService.getAttemptById(
        req.user!.userId,
        req.params.attemptId as string
      );
      return res.json({
        success: true,
        data: attempt,
      });
    } catch (err) {
      next(err);
    }
  }
}
