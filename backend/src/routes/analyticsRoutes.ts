import { Router } from 'express';
import { AnalyticsController } from '../controllers/analyticsController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.get('/overview', AnalyticsController.getOverview);
router.get('/performance', AnalyticsController.getPerformance);
router.get('/subjects', AnalyticsController.getSubjects);
router.get('/weak-topics', AnalyticsController.getWeakTopics);

export default router;
