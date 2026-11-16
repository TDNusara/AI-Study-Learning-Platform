import { Router } from 'express';
import { AIController } from '../controllers/aiController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Protect all AI RAG endpoints with JWT authentication
router.use(authenticateToken);

router.post('/chat', AIController.chat);
router.get('/conversations', AIController.getConversations);
router.get('/conversations/:id', AIController.getConversationById);
router.delete('/conversations/:id', AIController.deleteConversation);

export const aiRoutes = router;
