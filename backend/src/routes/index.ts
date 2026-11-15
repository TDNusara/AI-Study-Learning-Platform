import { Router } from 'express';
import { healthRoutes } from './healthRoutes';
import { authRoutes } from './authRoutes';
import { subjectRoutes } from './subjectRoutes';

const router = Router();

// Mount Routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/subjects', subjectRoutes);

export const apiRouter = router;
