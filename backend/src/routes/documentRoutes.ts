import { Router } from 'express';
import { DocumentController } from '../controllers/documentController';
import { authenticateToken } from '../middleware/authMiddleware';
import { documentUpload } from '../middleware/uploadMiddleware';

const router = Router();

// Protect all document endpoints with JWT authentication
router.use(authenticateToken);

router.post('/upload', documentUpload.single('file'), DocumentController.upload);
router.get('/', DocumentController.getAll);
router.get('/:id', DocumentController.getById);
router.get('/:id/download', DocumentController.download);
router.post('/:id/process', DocumentController.process);
router.delete('/:id', DocumentController.delete);

export const documentRoutes = router;
