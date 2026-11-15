import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('Document API Endpoints', () => {
  const app = createApp();

  it('POST /api/documents/upload should reject unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/documents/upload');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Missing or malformed authorization token');
  });

  it('GET /api/documents should reject unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/documents');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
