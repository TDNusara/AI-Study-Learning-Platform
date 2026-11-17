import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AnalyticsService } from '../services/analyticsService';

export class AnalyticsController {
  static async getOverview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const data = await AnalyticsService.getOverview(req.user!.userId);
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getPerformance(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const days = req.query.days ? parseInt(req.query.days as string, 10) : 30;
      const data = await AnalyticsService.getPerformanceHistory(req.user!.userId, days);
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getSubjects(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const data = await AnalyticsService.getSubjectMastery(req.user!.userId);
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getWeakTopics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const data = await AnalyticsService.getWeakTopics(req.user!.userId);
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
