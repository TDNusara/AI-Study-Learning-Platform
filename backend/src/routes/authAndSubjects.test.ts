import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';

// Test suite for Auth & Subject API routing and validation
describe('Auth & Subject API Endpoints', () => {
  const app = createApp();

  describe('POST /api/auth/register validation', () => {
    it('should reject invalid email format', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'invalid-email',
        password: 'Password123',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors[0].field).toBe('email');
    });

    it('should reject password with less than 8 characters', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'john@example.com',
        password: 'Pass1',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors[0].field).toBe('password');
    });
  });

  describe('POST /api/auth/login validation', () => {
    it('should reject empty login body', async () => {
      const res = await request(app).post('/api/auth/login').send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Protected Subject Endpoints', () => {
    it('GET /api/subjects should reject unauthenticated request with 401', async () => {
      const res = await request(app).get('/api/subjects');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Missing or malformed authorization token');
    });

    it('POST /api/subjects should reject request without valid Bearer token', async () => {
      const res = await request(app)
        .post('/api/subjects')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          name: 'Computer Networks',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid or forged authorization token');
    });
  });
});
