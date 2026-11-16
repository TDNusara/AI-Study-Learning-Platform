import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';
import { calculateSM2 } from '../ai/sm2';

describe('Phase 5: AI Learning Tools (Quizzes & Flashcards with SM-2)', () => {
  const app = createApp();
  let token: string;
  let testUserId: string;
  let testSubjectId: string;
  let testDocId: string;

  beforeAll(async () => {
    // 1. Create unique test user
    const email = `phase5_${Date.now()}@test.edu`;
    const regRes = await request(app).post('/api/auth/register').send({
      email,
      password: 'Password123!',
      firstName: 'Quiz',
      lastName: 'Tester',
    });
    token = regRes.body.data.accessToken;
    testUserId = regRes.body.data.user.id;

    // 2. Create test subject
    const subjRes = await request(app)
      .post('/api/subjects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cognitive Science 101',
        description: 'Memory, Attention, and Learning systems',
        colorCode: '#6366F1',
      });
    testSubjectId = subjRes.body.data.id;

    // 3. Create document and chunks for ingestion
    const doc = await prisma.document.create({
      data: {
        userId: testUserId,
        subjectId: testSubjectId,
        title: 'Memory Consolidation in the Hippocampus',
        fileName: 'memory_neuro.txt',
        fileKey: 'test_memory_neuro.txt',
        fileUrl: '/uploads/test_memory_neuro.txt',
        fileType: 'text/plain',
        fileSizeBytes: 2048,
        status: 'COMPLETED',
      },
    });
    testDocId = doc.id;

    await prisma.documentChunk.createMany({
      data: [
        {
          documentId: testDocId,
          chunkIndex: 0,
          pageNumber: 1,
          tokenCount: 45,
          content: 'The hippocampus is essential for declarative memory formation and episodic recall in mammals.',
          embedding: [0.1, 0.2, 0.3],
        },
        {
          documentId: testDocId,
          chunkIndex: 1,
          pageNumber: 2,
          tokenCount: 50,
          content: 'Long-term potentiation (LTP) provides a synaptic basis for memory consolidation through NMDA receptors.',
          embedding: [0.2, 0.3, 0.4],
        },
      ],
    });
  });

  describe('SM-2 Spaced Repetition Algorithm Unit Tests', () => {
    it('should correctly increment intervals for successful recall (rating >= 3)', () => {
      // First repetition (reps = 0)
      const step1 = calculateSM2({ repetitions: 0, easinessFactor: 2.5, intervalDays: 0, rating: 5 });
      expect(step1.repetitions).toBe(1);
      expect(step1.intervalDays).toBe(1);
      expect(step1.easinessFactor).toBeGreaterThanOrEqual(2.5);

      // Second repetition (reps = 1)
      const step2 = calculateSM2({
        repetitions: step1.repetitions,
        easinessFactor: step1.easinessFactor,
        intervalDays: step1.intervalDays,
        rating: 4,
      });
      expect(step2.repetitions).toBe(2);
      expect(step2.intervalDays).toBe(6);

      // Third repetition (reps = 2)
      const step3 = calculateSM2({
        repetitions: step2.repetitions,
        easinessFactor: step2.easinessFactor,
        intervalDays: step2.intervalDays,
        rating: 5,
      });
      expect(step3.repetitions).toBe(3);
      expect(step3.intervalDays).toBeGreaterThan(6);
    });

    it('should reset repetitions to 0 and interval to 1 on failed recall (rating < 3)', () => {
      const failed = calculateSM2({
        repetitions: 5,
        easinessFactor: 2.6,
        intervalDays: 30,
        rating: 1,
      });
      expect(failed.repetitions).toBe(0);
      expect(failed.intervalDays).toBe(1);
    });
  });

  describe('Quiz Generation, Taking & Grading', () => {
    let createdQuizId: string;

    it('POST /api/quizzes/generate should generate quiz from document chunks', async () => {
      const res = await request(app)
        .post('/api/quizzes/generate')
        .set('Authorization', `Bearer ${token}`)
        .send({
          subjectId: testSubjectId,
          documentId: testDocId,
          difficulty: 'MEDIUM',
          questionCount: 3,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.questions.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.questions[0].options.length).toBeGreaterThanOrEqual(2);

      createdQuizId = res.body.data.id;
    });

    it('GET /api/quizzes should list quizzes for the user', async () => {
      const res = await request(app)
        .get(`/api/quizzes?subjectId=${testSubjectId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('POST /api/quizzes/:id/submit should grade attempt and update topic progress', async () => {
      // First fetch the quiz to get the actual correct options
      const quizRes = await request(app)
        .get(`/api/quizzes/${createdQuizId}`)
        .set('Authorization', `Bearer ${token}`);

      const questions = quizRes.body.data.questions;
      expect(questions.length).toBeGreaterThanOrEqual(1);

      // Select the correct option for question 0
      const answers = questions.map((q: any) => {
        const correctOpt = q.options.find((opt: any) => opt.isCorrect);
        return {
          questionId: q.id,
          selectedOption: correctOpt ? correctOpt.id : 'unknown',
        };
      });

      const submitRes = await request(app)
        .post(`/api/quizzes/${createdQuizId}/submit`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          timeSpentSec: 42,
          answers,
        });

      expect(submitRes.status).toBe(201);
      expect(submitRes.body.success).toBe(true);
      expect(submitRes.body.data.score).toBeGreaterThanOrEqual(1);
      expect(submitRes.body.data.percentage).toBeGreaterThan(0);
      expect(submitRes.body.data.answers.length).toBe(questions.length);

      // Verify TopicProgress was recorded
      const topicProgress = await prisma.topicProgress.findFirst({
        where: { userId: testUserId, subjectId: testSubjectId },
      });
      expect(topicProgress).not.toBeNull();
      expect(topicProgress?.totalAttempts).toBe(1);
    });
  });

  describe('Flashcard Generation & SM-2 Reviews', () => {
    let createdSetId: string;
    let cardIdToReview: string;

    it('POST /api/flashcards/generate should generate a flashcard deck from document materials', async () => {
      const res = await request(app)
        .post('/api/flashcards/generate')
        .set('Authorization', `Bearer ${token}`)
        .send({
          subjectId: testSubjectId,
          documentId: testDocId,
          count: 4,
          title: 'Hippocampal Memory Flashcards',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.flashcards.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.flashcards[0].front).toBeDefined();
      expect(res.body.data.flashcards[0].back).toBeDefined();

      createdSetId = res.body.data.id;
      cardIdToReview = res.body.data.flashcards[0].id;
    });

    it('GET /api/flashcards/sets should return decks with card counts', async () => {
      const res = await request(app)
        .get(`/api/flashcards/sets?subjectId=${testSubjectId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].totalCards).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/flashcards/due should return cards due for review today', async () => {
      const res = await request(app)
        .get(`/api/flashcards/due?setId=${createdSetId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('POST /api/flashcards/review should apply SM-2 algorithm to update intervals', async () => {
      const res = await request(app)
        .post('/api/flashcards/review')
        .set('Authorization', `Bearer ${token}`)
        .send({
          flashcardId: cardIdToReview,
          rating: 4,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.repetitions).toBe(1);
      expect(res.body.data.intervalDays).toBe(1);
      expect(new Date(res.body.data.nextReviewDate).getTime()).toBeGreaterThan(Date.now());
    });
  });
});
