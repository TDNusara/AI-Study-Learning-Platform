import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';
import { Role } from '@prisma/client';

describe('Phase 7: Admin Panel & RBAC Security Tests', () => {
  const app = createApp();
  let studentToken: string;
  let adminToken: string;
  let studentUserId: string;
  let adminUserId: string;

  beforeAll(async () => {
    // 1. Create a Student user
    const studentEmail = `student_${Date.now()}@test.edu`;
    const studentRes = await request(app).post('/api/auth/register').send({
      email: studentEmail,
      password: 'Password123!',
      firstName: 'Normal',
      lastName: 'Student',
    });
    studentToken = studentRes.body.data.accessToken;
    studentUserId = studentRes.body.data.user.id;

    // 2. Create an Admin user
    const adminEmail = `admin_${Date.now()}@test.edu`;
    const adminRes = await request(app).post('/api/auth/register').send({
      email: adminEmail,
      password: 'AdminPassword123!',
      firstName: 'Super',
      lastName: 'Admin',
    });
    adminToken = adminRes.body.data.accessToken;
    adminUserId = adminRes.body.data.user.id;

    // Promote admin in database to Role.ADMIN
    await prisma.user.update({
      where: { id: adminUserId },
      data: { role: Role.ADMIN },
    });

    // Re-login to get an access token with Role.ADMIN payload
    const loginRes = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: 'AdminPassword123!',
    });
    adminToken = loginRes.body.data.accessToken;
  });

  describe('Role-Based Access Control (RBAC)', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/admin/metrics');
      expect(res.status).toBe(401);
    });

    it('should reject student users with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/admin/metrics')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Forbidden');
    });

    it('should allow admin users to access platform metrics', async () => {
      const res = await request(app)
        .get('/api/admin/metrics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users).toBeDefined();
      expect(res.body.data.users.total).toBeGreaterThanOrEqual(2);
      expect(res.body.data.content).toBeDefined();
      expect(res.body.data.system.status).toBe('HEALTHY');
    });
  });

  describe('Admin User & Content Management', () => {
    it('GET /api/admin/users should list paginated users', async () => {
      const res = await request(app)
        .get('/api/admin/users?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users.length).toBeGreaterThanOrEqual(2);
      expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(2);
      expect(res.body.data.users[0]._count).toBeDefined();
    });

    it('PATCH /api/admin/users/:id/role should allow updating a user role', async () => {
      const res = await request(app)
        .patch(`/api/admin/users/${studentUserId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'ADMIN' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.role).toBe('ADMIN');

      // Revert back to STUDENT
      const revertRes = await request(app)
        .patch(`/api/admin/users/${studentUserId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'STUDENT' });

      expect(revertRes.status).toBe(200);
      expect(revertRes.body.data.role).toBe('STUDENT');
    });

    it('GET /api/admin/documents should return system-wide documents', async () => {
      const res = await request(app)
        .get('/api/admin/documents')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.documents)).toBe(true);
      expect(res.body.data.pagination).toBeDefined();
    });

    it('DELETE /api/admin/users/:id should allow an admin to delete a user', async () => {
      // Create a dummy user to delete
      const dummy = await prisma.user.create({
        data: {
          email: `to_delete_${Date.now()}@test.edu`,
          passwordHash: 'dummy',
          firstName: 'Temp',
          lastName: 'User',
        },
      });

      const res = await request(app)
        .delete(`/api/admin/users/${dummy.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const check = await prisma.user.findUnique({ where: { id: dummy.id } });
      expect(check).toBeNull();
    });
  });
});
