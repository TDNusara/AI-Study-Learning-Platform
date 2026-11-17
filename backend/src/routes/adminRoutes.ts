import { Router } from 'express';
import { AdminController } from '../controllers/adminController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';
import { Role } from '@prisma/client';

const router = Router();

// Protect ALL admin endpoints with authentication and ADMIN role verification
router.use(authenticateToken);
router.use(requireRole(Role.ADMIN));

router.get('/metrics', AdminController.getMetrics);
router.get('/users', AdminController.listUsers);
router.patch('/users/:id/role', AdminController.updateRole);
router.delete('/users/:id', AdminController.deleteUser);
router.get('/documents', AdminController.listDocuments);
router.post('/documents/:id/reindex', AdminController.reindexDocument);

export default router;
