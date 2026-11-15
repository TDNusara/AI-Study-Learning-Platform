import { Router } from 'express';
import { healthRoutes } from './healthRoutes';
import { authRoutes } from './authRoutes';
import { subjectRoutes } from './subjectRoutes';
import { documentRoutes } from './documentRoutes';

const router = Router();

// Mount Routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/subjects', subjectRoutes);
router.use('/documents', documentRoutes);

export const apiRouter = router;
