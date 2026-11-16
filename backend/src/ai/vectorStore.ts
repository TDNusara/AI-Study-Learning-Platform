import { prisma } from '../config/prisma';
import { RetrievedChunkContext } from './aiService';

export class VectorStore {
  /**
   * Calculates cosine similarity between two numeric arrays
   */
  static cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length || a.length === 0) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Retrieves the most relevant chunks for a question embedding
   */
  static async searchSimilarChunks(
    userId: string,
    queryEmbedding: number[],
    options: {
      subjectId?: string;
      documentId?: string;
      topK?: number;
      minSimilarity?: number;
    }
  ): Promise<RetrievedChunkContext[]> {
    const topK = options.topK || 5;
    const minSimilarity = options.minSimilarity || 0.45;

    // 1. Fetch chunks candidate pool from PostgreSQL
    const chunks = await prisma.documentChunk.findMany({
      where: {
        document: {
          userId,
          status: 'COMPLETED',
          ...(options.subjectId ? { subjectId: options.subjectId } : {}),
          ...(options.documentId ? { id: options.documentId } : {}),
        },
      },
      include: {
        document: {
          select: {
            id: true,
            title: true,
            fileName: true,
          },
        },
      },
      take: 200, // Search within top 200 most recent subject chunks
      orderBy: { createdAt: 'desc' },
    });

    if (chunks.length === 0) {
      return [];
    }

    // 2. Score similarity for each chunk
    const scoredChunks = chunks
      .map((chunk) => {
        const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding);
        return {
          documentId: chunk.document.id,
          title: chunk.document.title,
          pageNumber: chunk.pageNumber,
          content: chunk.content,
          similarity,
        };
      })
      .filter((c) => c.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity);

    return scoredChunks.slice(0, topK);
  }
}
