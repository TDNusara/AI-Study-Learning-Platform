import { Router } from 'express';
import { healthRoutes } from './healthRoutes';

const router = Router();

// Mount Health Check
router.use('/health', healthRoutes);

export const apiRouter = router;
