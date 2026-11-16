import { prisma } from '../config/prisma';
import { AIService, Citation } from '../ai/aiService';
import { VectorStore } from '../ai/vectorStore';
import { AppError } from '../middleware/errorHandler';

export interface ChatInput {
  conversationId?: string;
  subjectId?: string;
  documentId?: string;
  question: string;
}

export interface ChatResponse {
  conversationId: string;
  messageId: string;
  answer: string;
  citations: Citation[];
}

export class RAGService {
  /**
   * Main RAG Query Pipeline:
   * 1. Conversation management
   * 2. Semantic vector retrieval
   * 3. Grounded answer generation
   * 4. Citations & message persistence
   */
  static async askQuestion(userId: string, input: ChatInput): Promise<ChatResponse> {
    const { question, subjectId, documentId } = input;

    if (!question || question.trim().length === 0) {
      const error: AppError = new Error('Question cannot be empty');
      error.statusCode = 400;
      throw error;
    }

    // 1. Resolve or create Conversation
    let conversation;
    if (input.conversationId) {
      conversation = await prisma.conversation.findFirst({
        where: { id: input.conversationId, userId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 10,
          },
        },
      });

      if (!conversation) {
        const error: AppError = new Error('Conversation not found');
        error.statusCode = 404;
        throw error;
      }
    } else {
      // Derive a clean title from the first question
      const title = question.length > 40 ? question.substring(0, 40) + '...' : question;
      conversation = await prisma.conversation.create({
        data: {
          userId,
          subjectId: subjectId || null,
          title,
        },
        include: {
          messages: true,
        },
      });
    }

    // 2. Save user message in conversation
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: 'USER',
        content: question,
      },
    });

    // 3. Generate embedding for student's question
    const queryEmbedding = await AIService.generateEmbedding(question);

    // 4. Retrieve top-K relevant chunks across uploaded notes
    const effectiveSubjectId = subjectId || conversation.subjectId || undefined;
    const retrievedChunks = await VectorStore.searchSimilarChunks(userId, queryEmbedding, {
      subjectId: effectiveSubjectId,
      documentId,
      topK: 5,
      minSimilarity: 0.35,
    });

    // 5. Generate Grounded AI Answer with page citations
    const history = conversation.messages.map((m) => ({
      sender: m.sender,
      content: m.content,
    }));

    const aiResult = await AIService.generateRAGAnswer(question, retrievedChunks, history);

    // 6. Save assistant message with citations JSON
    const assistantMessage = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: 'ASSISTANT',
        content: aiResult.content,
        citations: aiResult.citations as any,
      },
    });

    return {
      conversationId: conversation.id,
      messageId: assistantMessage.id,
      answer: aiResult.content,
      citations: aiResult.citations,
    };
  }

  static async getUserConversations(userId: string) {
    return prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  static async getConversationById(userId: string, conversationId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!conversation) {
      const error: AppError = new Error('Conversation not found');
      error.statusCode = 404;
      throw error;
    }

    return conversation;
  }

  static async deleteConversation(userId: string, conversationId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      const error: AppError = new Error('Conversation not found');
      error.statusCode = 404;
      throw error;
    }

    await prisma.conversation.delete({
      where: { id: conversationId },
    });

    return { id: conversationId };
  }
}
