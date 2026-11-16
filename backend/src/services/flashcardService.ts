import { prisma } from '../config/prisma';
import { AIService, RetrievedChunkContext } from '../ai/aiService';
import { calculateSM2 } from '../ai/sm2';

export interface GenerateFlashcardInput {
  subjectId: string;
  documentId?: string;
  title?: string;
  topic?: string;
  count?: number;
}

export interface ReviewFlashcardInput {
  flashcardId: string;
  rating: number; // 0 to 5
}

export class FlashcardService {
  /**
   * Generates a new Flashcard Deck using AI grounded in course documents
   */
  static async generateFlashcardSet(userId: string, input: GenerateFlashcardInput) {
    const subject = await prisma.subject.findFirst({
      where: { id: input.subjectId, userId },
    });

    if (!subject) {
      throw new Error('Subject not found or access denied');
    }

    const whereClause: any = {
      document: {
        subjectId: input.subjectId,
        userId,
      },
    };

    if (input.documentId) {
      whereClause.documentId = input.documentId;
    }

    const chunks = await prisma.documentChunk.findMany({
      where: whereClause,
      include: {
        document: {
          select: { title: true, id: true },
        },
      },
      take: 20,
    });

    if (!chunks || chunks.length === 0) {
      throw new Error(
        'No processed study documents found for this subject. Please upload notes first.'
      );
    }

    const contextChunks: RetrievedChunkContext[] = chunks.map((c) => ({
      documentId: c.document.id,
      title: c.document.title,
      pageNumber: c.pageNumber,
      content: c.content,
      similarity: 1.0,
    }));

    const count = Math.min(Math.max(input.count || 10, 3), 30);
    const topic = input.topic || subject.name;
    const generatedCards = await AIService.generateFlashcardItems(contextChunks, count, topic);

    const title = input.title || `${topic} Flashcards`;

    const set = await prisma.$transaction(async (tx) => {
      const createdSet = await tx.flashcardSet.create({
        data: {
          userId,
          subjectId: input.subjectId,
          documentId: input.documentId || null,
          title,
          description: `Active recall study deck generated from ${chunks.length} material excerpts.`,
        },
      });

      if (generatedCards.length > 0) {
        await tx.flashcard.createMany({
          data: generatedCards.map((card) => ({
            setId: createdSet.id,
            front: card.front,
            back: card.back,
            hint: card.hint || null,
            easinessFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            nextReviewDate: new Date(),
          })),
        });
      }

      return createdSet;
    });

    return this.getFlashcardSetById(userId, set.id);
  }

  /**
   * Retrieves all flashcard sets for a user with due-card counts
   */
  static async getFlashcardSets(userId: string, subjectId?: string) {
    const whereClause: any = { userId };
    if (subjectId) {
      whereClause.subjectId = subjectId;
    }

    const sets = await prisma.flashcardSet.findMany({
      where: whereClause,
      include: {
        subject: { select: { id: true, name: true, colorCode: true } },
        document: { select: { id: true, title: true } },
        flashcards: {
          select: {
            id: true,
            nextReviewDate: true,
            repetitions: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();

    return sets.map((s) => {
      const totalCards = s.flashcards.length;
      const dueCount = s.flashcards.filter((c) => new Date(c.nextReviewDate) <= now).length;
      const masteredCount = s.flashcards.filter((c) => c.repetitions >= 3).length;

      return {
        id: s.id,
        title: s.title,
        description: s.description,
        subject: s.subject,
        document: s.document,
        totalCards,
        dueCount,
        masteredCount,
        createdAt: s.createdAt,
      };
    });
  }

  /**
   * Retrieves a single set and its flashcards
   */
  static async getFlashcardSetById(userId: string, setId: string) {
    const set = await prisma.flashcardSet.findFirst({
      where: { id: setId, userId },
      include: {
        subject: { select: { id: true, name: true, colorCode: true } },
        document: { select: { id: true, title: true } },
        flashcards: {
          orderBy: { nextReviewDate: 'asc' },
        },
      },
    });

    if (!set) {
      throw new Error('Flashcard deck not found or unauthorized');
    }

    return set;
  }

  /**
   * Retrieves cards currently due for review across sets or a specific set
   */
  static async getDueCards(userId: string, setId?: string, subjectId?: string) {
    const now = new Date();
    const whereClause: any = {
      set: { userId },
      nextReviewDate: { lte: now },
    };

    if (setId) {
      whereClause.setId = setId;
    } else if (subjectId) {
      whereClause.set = { userId, subjectId };
    }

    return prisma.flashcard.findMany({
      where: whereClause,
      include: {
        set: {
          select: {
            id: true,
            title: true,
            subject: { select: { id: true, name: true, colorCode: true } },
          },
        },
      },
      orderBy: { nextReviewDate: 'asc' },
    });
  }

  /**
   * Submits a spaced repetition review rating (0-5) for a card
   */
  static async reviewFlashcard(userId: string, input: ReviewFlashcardInput) {
    const card = await prisma.flashcard.findUnique({
      where: { id: input.flashcardId },
      include: { set: true },
    });

    if (!card || card.set.userId !== userId) {
      throw new Error('Flashcard not found or unauthorized');
    }

    // Run SM-2 algorithm
    const sm2Result = calculateSM2({
      repetitions: card.repetitions,
      easinessFactor: card.easinessFactor,
      intervalDays: card.intervalDays,
      rating: input.rating,
    });

    // Record review and update card
    const updatedCard = await prisma.$transaction(async (tx) => {
      await tx.flashcardReview.create({
        data: {
          flashcardId: card.id,
          userId,
          rating: Math.max(0, Math.min(5, Math.round(input.rating))),
        },
      });

      return tx.flashcard.update({
        where: { id: card.id },
        data: {
          repetitions: sm2Result.repetitions,
          easinessFactor: sm2Result.easinessFactor,
          intervalDays: sm2Result.intervalDays,
          nextReviewDate: sm2Result.nextReviewDate,
          lastReviewedAt: new Date(),
        },
      });
    });

    return updatedCard;
  }
}
