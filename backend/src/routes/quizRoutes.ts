import { Router } from 'express';
import { QuizController } from '../controllers/quizController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/generate', QuizController.generate);
router.get('/', QuizController.list);
router.get('/:id', QuizController.getById);
router.post('/:id/submit', QuizController.submitAttempt);
router.get('/:id/attempts/:attemptId', QuizController.getAttempt);

export default router;
