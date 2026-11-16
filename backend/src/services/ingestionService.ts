import fs from 'fs';
import { prisma } from '../config/prisma';
import { getStorageService } from './storageService';
import { DocumentExtractor } from '../ai/extractor';
import { DocumentChunker } from '../ai/chunker';
import { AIService } from '../ai/aiService';

export class IngestionService {
  private static storage = getStorageService();

  /**
   * Processes a document: extracts text, chunks, embeds, and updates status
   */
  static async processDocument(documentId: string): Promise<void> {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new Error(`Document not found: ${documentId}`);
    }

    try {
      // 1. Mark document as PROCESSING
      await prisma.document.update({
        where: { id: documentId },
        data: { status: 'PROCESSING', errorMessage: null },
      });

      // 2. Read file from storage into buffer
      let buffer: Buffer;
      if (this.storage.getFilePath) {
        const filePath = this.storage.getFilePath(document.fileKey);
        buffer = await fs.promises.readFile(filePath);
      } else {
        const stream = await this.storage.getFileStream(document.fileKey);
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        buffer = Buffer.concat(chunks);
      }

      // 3. Extract text page-by-page
      const extraction = await DocumentExtractor.extract(buffer, document.fileType);

      // 4. Split into contextual chunks
      const chunkDrafts = DocumentChunker.splitPages(extraction.pages);

      // 5. Delete any existing chunks for this document (re-processing safety)
      await prisma.documentChunk.deleteMany({
        where: { documentId },
      });

      // 6. Generate embeddings and persist chunks
      for (const draft of chunkDrafts) {
        const embedding = await AIService.generateEmbedding(draft.content);

        await prisma.documentChunk.create({
          data: {
            documentId,
            chunkIndex: draft.chunkIndex,
            content: draft.content,
            pageNumber: draft.pageNumber,
            tokenCount: draft.tokenCount,
            embedding,
          },
        });
      }

      // 7. Mark as COMPLETED and update page count
      await prisma.document.update({
        where: { id: documentId },
        data: {
          status: 'COMPLETED',
          pageCount: extraction.totalPages,
          errorMessage: null,
        },
      });

      console.log(`✅ Ingested document "${document.title}": ${extraction.totalPages} pages, ${chunkDrafts.length} chunks.`);
    } catch (err: any) {
      console.error(`❌ Failed to ingest document ${documentId}:`, err);

      await prisma.document.update({
        where: { id: documentId },
        data: {
          status: 'FAILED',
          errorMessage: err.message || 'Text extraction or embedding failed',
        },
      });

      throw err;
    }
  }
}
