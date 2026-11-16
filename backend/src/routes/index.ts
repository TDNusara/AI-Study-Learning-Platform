import { Router } from 'express';
import { healthRoutes } from './healthRoutes';
import { authRoutes } from './authRoutes';
import { subjectRoutes } from './subjectRoutes';
import { documentRoutes } from './documentRoutes';
import { aiRoutes } from './aiRoutes';
import quizRoutes from './quizRoutes';
import flashcardRoutes from './flashcardRoutes';

const router = Router();

// Mount Routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/subjects', subjectRoutes);
router.use('/documents', documentRoutes);
router.use('/ai', aiRoutes);
router.use('/quizzes', quizRoutes);
router.use('/flashcards', flashcardRoutes);

export const apiRouter = router;
