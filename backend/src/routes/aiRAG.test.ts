import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { DocumentChunker } from '../ai/chunker';
import { VectorStore } from '../ai/vectorStore';
import { DocumentExtractor } from '../ai/extractor';

describe('Phase 4: AI & RAG Engine Tests', () => {
  const app = createApp();

  describe('DocumentExtractor', () => {
    it('should extract text from plain text buffer', async () => {
      const sample = Buffer.from('Chapter 1: Relational Algebra and SQL queries.');
      const result = await DocumentExtractor.extract(sample, 'txt');

      expect(result.totalPages).toBe(1);
      expect(result.pages[0].text).toContain('Relational Algebra');
    });
  });

  describe('DocumentChunker', () => {
    it('should split long pages into chunks with overlap', () => {
      const longText = 'Sentence A. '.repeat(100);
      const pages = [{ pageNumber: 1, text: longText }];

      const chunks = DocumentChunker.splitPages(pages, { chunkSize: 200, chunkOverlap: 40 });

      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].pageNumber).toBe(1);
      expect(chunks[0].tokenCount).toBeGreaterThan(0);
      expect(chunks[0].chunkIndex).toBe(0);
    });
  });

  describe('VectorStore Math', () => {
    it('should return 1.0 for identical vectors', () => {
      const vecA = [0.5, 0.5, 0.5, 0.5];
      const vecB = [0.5, 0.5, 0.5, 0.5];

      const sim = VectorStore.cosineSimilarity(vecA, vecB);
      expect(sim).toBeCloseTo(1.0, 4);
    });

    it('should return 0.0 for orthogonal vectors', () => {
      const vecA = [1, 0, 0, 0];
      const vecB = [0, 1, 0, 0];

      const sim = VectorStore.cosineSimilarity(vecA, vecB);
      expect(sim).toBeCloseTo(0.0, 4);
    });
  });

  describe('AI REST Endpoints', () => {
    it('POST /api/ai/chat should reject unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/ai/chat').send({
        question: 'What is ACID?',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/ai/conversations should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/ai/conversations');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
