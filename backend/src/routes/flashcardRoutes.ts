import { Router } from 'express';
import { FlashcardController } from '../controllers/flashcardController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/generate', FlashcardController.generate);
router.get('/sets', FlashcardController.listSets);
router.get('/sets/:id', FlashcardController.getSetById);
router.get('/due', FlashcardController.getDueCards);
router.post('/review', FlashcardController.review);

export default router;
