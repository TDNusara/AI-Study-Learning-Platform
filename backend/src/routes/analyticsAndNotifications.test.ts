import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';

describe('Phase 6: Learning Analytics, Weak-Topic Detection & Notifications', () => {
  const app = createApp();
  let token: string;
  let testUserId: string;
  let testSubjectId: string;
  let createdNotificationId: string;

  beforeAll(async () => {
    // 1. Create unique test user
    const email = `phase6_${Date.now()}@test.edu`;
    const regRes = await request(app).post('/api/auth/register').send({
      email,
      password: 'Password123!',
      firstName: 'Analytics',
      lastName: 'Tester',
    });
    token = regRes.body.data.accessToken;
    testUserId = regRes.body.data.user.id;

    // 2. Create subject
    const subjRes = await request(app)
      .post('/api/subjects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Distributed Systems',
        description: 'Consensus, Replication, and Fault Tolerance',
        colorCode: '#0EA5E9',
      });
    testSubjectId = subjRes.body.data.id;

    // 3. Create document for recommendations
    await prisma.document.create({
      data: {
        userId: testUserId,
        subjectId: testSubjectId,
        title: 'Raft Consensus Protocol Whitepaper',
        fileName: 'raft.pdf',
        fileKey: 'test_raft.pdf',
        fileUrl: '/uploads/test_raft.pdf',
        fileType: 'application/pdf',
        fileSizeBytes: 4096,
        pageCount: 18,
        status: 'COMPLETED',
      },
    });

    // 4. Create TopicProgress records (1 weak topic < 70%, 1 strong topic >= 70%)
    await prisma.topicProgress.createMany({
      data: [
        {
          userId: testUserId,
          subjectId: testSubjectId,
          topicName: 'Byzantine Fault Tolerance',
          masteryScore: 45.0, // WEAK TOPIC
          totalAttempts: 2,
          correctAnswers: 1,
        },
        {
          userId: testUserId,
          subjectId: testSubjectId,
          topicName: 'Log Replication in Raft',
          masteryScore: 90.0, // STRONG TOPIC
          totalAttempts: 3,
          correctAnswers: 3,
        },
      ],
    });

    // 5. Create a Quiz & QuizAttempt
    const quiz = await prisma.quiz.create({
      data: {
        userId: testUserId,
        subjectId: testSubjectId,
        title: 'Distributed Systems Quiz 1',
        topic: 'Byzantine Fault Tolerance',
        difficulty: 'HARD',
        totalQuestions: 5,
      },
    });

    await prisma.quizAttempt.create({
      data: {
        userId: testUserId,
        quizId: quiz.id,
        score: 3,
        maxScore: 5,
        percentage: 60.0,
        timeSpentSec: 150,
        completedAt: new Date(),
      },
    });
  });

  describe('Learning Analytics Endpoints', () => {
    it('GET /api/analytics/overview should return comprehensive student metrics', async () => {
      const res = await request(app)
        .get('/api/analytics/overview')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.avgQuizScore).toBe(60.0);
      expect(res.body.data.totalQuizAttempts).toBe(1);
      expect(res.body.data.totalStudyTimeSec).toBe(150);
      expect(res.body.data.weakTopicsCount).toBe(1);
      expect(res.body.data.streakDays).toBe(1);
      expect(res.body.data.totalSubjects).toBe(1);
    });

    it('GET /api/analytics/performance should return chronological performance history', async () => {
      const res = await request(app)
        .get('/api/analytics/performance?days=7')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].averageScore).toBe(60.0);
    });

    it('GET /api/analytics/subjects should return per-subject mastery breakdown', async () => {
      const res = await request(app)
        .get('/api/analytics/subjects')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].subjectName).toBe('Distributed Systems');
      expect(res.body.data[0].totalTopics).toBe(2);
      expect(res.body.data[0].weakTopicsCount).toBe(1);
      expect(res.body.data[0].masteryScore).toBe(67.5); // (45 + 90) / 2
    });

    it('GET /api/analytics/weak-topics should detect weak topics (< 70%) with recommended reading', async () => {
      const res = await request(app)
        .get('/api/analytics/weak-topics')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].topicName).toBe('Byzantine Fault Tolerance');
      expect(res.body.data[0].masteryScore).toBe(45.0);
      expect(res.body.data[0].recommendedDocs.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].recommendedDocs[0].title).toBe('Raft Consensus Protocol Whitepaper');
    });
  });

  describe('In-App Notification Center Endpoints', () => {
    it('GET /api/notifications should return notifications and auto-generate weak topic recommendations', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.notifications.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.unreadCount).toBeGreaterThanOrEqual(1);

      const weakAlert = res.body.data.notifications.find((n: any) =>
        n.title.includes('Byzantine Fault Tolerance')
      );
      expect(weakAlert).toBeDefined();
      expect(weakAlert.type).toBe('RECOMMENDATION');

      createdNotificationId = res.body.data.notifications[0].id;
    });

    it('PATCH /api/notifications/:id/read should mark a single notification as read', async () => {
      const res = await request(app)
        .patch(`/api/notifications/${createdNotificationId}/read`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const checkRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${token}`);

      const notif = checkRes.body.data.notifications.find((n: any) => n.id === createdNotificationId);
      expect(notif.isRead).toBe(true);
    });

    it('POST /api/notifications/read-all should mark all user notifications as read', async () => {
      const res = await request(app)
        .post('/api/notifications/read-all')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const checkRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${token}`);

      expect(checkRes.body.data.unreadCount).toBe(0);
    });
  });
});
