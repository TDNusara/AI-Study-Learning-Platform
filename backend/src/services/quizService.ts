import { prisma } from '../config/prisma';
import { AIService, RetrievedChunkContext } from '../ai/aiService';
import { Difficulty, QuestionType } from '@prisma/client';

export interface GenerateQuizInput {
  subjectId: string;
  documentId?: string;
  topic?: string;
  difficulty?: Difficulty;
  questionCount?: number;
  questionTypes?: QuestionType[];
}

export interface SubmitQuizAnswerInput {
  questionId: string;
  selectedOption?: string; // option text or optionId
}

export interface SubmitQuizAttemptInput {
  timeSpentSec: number;
  answers: SubmitQuizAnswerInput[];
}

export class QuizService {
  /**
   * Generates a new AI Quiz grounded in subject/document materials
   */
  static async generateQuiz(userId: string, input: GenerateQuizInput) {
    // 1. Verify subject belongs to user
    const subject = await prisma.subject.findFirst({
      where: { id: input.subjectId, userId },
    });

    if (!subject) {
      throw new Error('Subject not found or access denied');
    }

    // 2. Fetch relevant chunks from document or subject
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
        'No processed study documents found for this subject. Please upload and process notes first.'
      );
    }

    const contextChunks: RetrievedChunkContext[] = chunks.map((c) => ({
      documentId: c.document.id,
      title: c.document.title,
      pageNumber: c.pageNumber,
      content: c.content,
      similarity: 1.0,
    }));

    const difficulty = input.difficulty || Difficulty.MEDIUM;
    const questionCount = Math.min(Math.max(input.questionCount || 5, 1), 20);
    const questionTypes = input.questionTypes && input.questionTypes.length > 0
      ? input.questionTypes
      : [QuestionType.MULTIPLE_CHOICE, QuestionType.TRUE_FALSE];

    const topic = input.topic || subject.name;

    // 3. Generate questions via AI
    const generatedQuestions = await AIService.generateQuizQuestions(contextChunks, {
      topic,
      difficulty,
      questionCount,
      questionTypes,
    });

    // 4. Save Quiz and Questions in database transaction
    const quiz = await prisma.$transaction(async (tx) => {
      const newQuiz = await tx.quiz.create({
        data: {
          userId,
          subjectId: input.subjectId,
          documentId: input.documentId || null,
          title: `${topic} Quiz (${difficulty.toLowerCase()})`,
          topic,
          difficulty,
          totalQuestions: generatedQuestions.length,
        },
      });

      for (let i = 0; i < generatedQuestions.length; i++) {
        const q = generatedQuestions[i];
        const createdQuestion = await tx.quizQuestion.create({
          data: {
            quizId: newQuiz.id,
            questionType: q.questionType,
            questionText: q.questionText,
            explanation: q.explanation,
            orderNumber: i + 1,
          },
        });

        if (q.options && q.options.length > 0) {
          await tx.quizOption.createMany({
            data: q.options.map((opt) => ({
              questionId: createdQuestion.id,
              optionText: opt.optionText,
              isCorrect: opt.isCorrect,
            })),
          });
        }
      }

      return newQuiz;
    });

    return this.getQuizById(userId, quiz.id);
  }

  /**
   * Retrieves all quizzes created by a user, optionally filtered by subject
   */
  static async getQuizzes(userId: string, subjectId?: string) {
    const whereClause: any = { userId };
    if (subjectId) {
      whereClause.subjectId = subjectId;
    }

    return prisma.quiz.findMany({
      where: whereClause,
      include: {
        subject: { select: { id: true, name: true, colorCode: true } },
        document: { select: { id: true, title: true } },
        attempts: {
          orderBy: { completedAt: 'desc' },
          take: 1,
          select: { id: true, score: true, maxScore: true, percentage: true, completedAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Retrieves full quiz details including questions and options
   */
  static async getQuizById(userId: string, quizId: string) {
    const quiz = await prisma.quiz.findFirst({
      where: { id: quizId, userId },
      include: {
        subject: { select: { id: true, name: true, colorCode: true } },
        document: { select: { id: true, title: true } },
        questions: {
          orderBy: { orderNumber: 'asc' },
          include: {
            options: {
              select: { id: true, optionText: true, isCorrect: true },
            },
          },
        },
        attempts: {
          orderBy: { completedAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!quiz) {
      throw new Error('Quiz not found or unauthorized');
    }

    return quiz;
  }

  /**
   * Submits and automatically grades a student's quiz attempt
   */
  static async submitQuizAttempt(
    userId: string,
    quizId: string,
    input: SubmitQuizAttemptInput
  ) {
    const quiz = await prisma.quiz.findFirst({
      where: { id: quizId, userId },
      include: {
        questions: {
          include: { options: true },
        },
        subject: true,
      },
    });

    if (!quiz) {
      throw new Error('Quiz not found or unauthorized');
    }

    let earnedScore = 0;
    const maxScore = quiz.questions.length;
    const answersData: {
      questionId: string;
      selectedOption: string | null;
      isCorrect: boolean;
      pointsAwarded: number;
    }[] = [];

    for (const q of quiz.questions) {
      const studentAns = input.answers.find((a) => a.questionId === q.id);
      const chosen = studentAns?.selectedOption?.trim() || null;
      let isCorrect = false;

      if (q.questionType === QuestionType.MULTIPLE_CHOICE || q.questionType === QuestionType.TRUE_FALSE) {
        // Find correct option
        const correctOpt = q.options.find((opt) => opt.isCorrect);
        if (correctOpt && chosen) {
          // Check match against option id OR option text
          if (chosen === correctOpt.id || chosen.toLowerCase() === correctOpt.optionText.toLowerCase()) {
            isCorrect = true;
          }
        }
      } else if (q.questionType === QuestionType.SHORT_ANSWER) {
        // Check short answer against correct options / keywords
        const correctOpt = q.options.find((opt) => opt.isCorrect);
        if (correctOpt && chosen) {
          const expectedWords = correctOpt.optionText.toLowerCase().split(/\s+/).filter(w => w.length > 3);
          const studentWords = chosen.toLowerCase();
          const matches = expectedWords.filter(w => studentWords.includes(w));
          if (matches.length >= Math.ceil(expectedWords.length * 0.4) || studentWords.includes(correctOpt.optionText.toLowerCase())) {
            isCorrect = true;
          }
        }
      }

      const points = isCorrect ? 1 : 0;
      earnedScore += points;

      answersData.push({
        questionId: q.id,
        selectedOption: chosen,
        isCorrect,
        pointsAwarded: points,
      });
    }

    const percentage = maxScore > 0 ? Number(((earnedScore / maxScore) * 100).toFixed(1)) : 0;

    // Transaction to record attempt and update topic progress
    const attempt = await prisma.$transaction(async (tx) => {
      const createdAttempt = await tx.quizAttempt.create({
        data: {
          userId,
          quizId,
          score: earnedScore,
          maxScore,
          percentage,
          timeSpentSec: input.timeSpentSec || 0,
        },
      });

      await tx.quizAnswer.createMany({
        data: answersData.map((a) => ({
          attemptId: createdAttempt.id,
          questionId: a.questionId,
          selectedOption: a.selectedOption,
          isCorrect: a.isCorrect,
          pointsAwarded: a.pointsAwarded,
        })),
      });

      // Update TopicProgress for empirical tracking (Phase 6 foundation)
      const topicName = quiz.topic || quiz.subject.name;
      const existingProgress = await tx.topicProgress.findFirst({
        where: {
          userId,
          subjectId: quiz.subjectId,
          topicName,
        },
      });

      if (existingProgress) {
        const totalAttempts = existingProgress.totalAttempts + 1;
        const totalQuestions = existingProgress.totalAttempts * maxScore + maxScore;
        const totalCorrect = existingProgress.correctAnswers + earnedScore;
        const masteryScore = Number(((totalCorrect / Math.max(totalQuestions, 1)) * 100).toFixed(1));

        await tx.topicProgress.update({
          where: { id: existingProgress.id },
          data: {
            totalAttempts,
            correctAnswers: totalCorrect,
            masteryScore,
          },
        });
      } else {
        await tx.topicProgress.create({
          data: {
            userId,
            subjectId: quiz.subjectId,
            topicName,
            masteryScore: percentage,
            totalAttempts: 1,
            correctAnswers: earnedScore,
          },
        });
      }

      return createdAttempt;
    });

    return this.getAttemptById(userId, attempt.id);
  }

  /**
   * Retrieves single attempt details with complete question-by-question review
   */
  static async getAttemptById(userId: string, attemptId: string) {
    const attempt = await prisma.quizAttempt.findFirst({
      where: { id: attemptId, userId },
      include: {
        quiz: {
          include: {
            subject: { select: { id: true, name: true, colorCode: true } },
            questions: {
              include: {
                options: true,
              },
            },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      throw new Error('Attempt not found or unauthorized');
    }

    return attempt;
  }
}
