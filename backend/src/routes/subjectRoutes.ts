import { Router } from 'express';
import { SubjectController } from '../controllers/subjectController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Protect all subject routes with JWT authentication
router.use(authenticateToken);

router.post('/', SubjectController.create);
router.get('/', SubjectController.getAll);
router.get('/:id', SubjectController.getById);
router.put('/:id', SubjectController.update);
router.delete('/:id', SubjectController.delete);

export const subjectRoutes = router;
