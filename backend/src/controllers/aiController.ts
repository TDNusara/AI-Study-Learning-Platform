import { Response, NextFunction } from 'express';
import { RAGService } from '../services/ragService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export class AIController {
  static async chat(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { conversationId, subjectId, documentId, question } = req.body;

      const response = await RAGService.askQuestion(userId, {
        conversationId,
        subjectId,
        documentId,
        question,
      });

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getConversations(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const conversations = await RAGService.getUserConversations(userId);

      res.status(200).json({
        success: true,
        data: conversations,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getConversationById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;

      const conversation = await RAGService.getConversationById(userId, id);

      res.status(200).json({
        success: true,
        data: conversation,
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteConversation(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const id = req.params.id as string;

      await RAGService.deleteConversation(userId, id);

      res.status(200).json({
        success: true,
        message: 'Conversation deleted successfully',
      });
    } catch (err) {
      next(err);
    }
  }
}
