import { ExtractedPage } from './extractor';

export interface DocumentChunkDraft {
  chunkIndex: number;
  content: string;
  pageNumber: number;
  tokenCount: number;
}

export interface ChunkerOptions {
  chunkSize?: number; // Target characters per chunk
  chunkOverlap?: number; // Overlapping characters
}

export class DocumentChunker {
  private static DEFAULT_CHUNK_SIZE = 800;
  private static DEFAULT_CHUNK_OVERLAP = 150;

  /**
   * Splits extracted pages into contextual overlapping chunks
   */
  static splitPages(
    pages: ExtractedPage[],
    options: ChunkerOptions = {}
  ): DocumentChunkDraft[] {
    const chunkSize = options.chunkSize || this.DEFAULT_CHUNK_SIZE;
    const chunkOverlap = options.chunkOverlap || this.DEFAULT_CHUNK_OVERLAP;

    const chunks: DocumentChunkDraft[] = [];
    let globalIndex = 0;

    for (const page of pages) {
      const pageText = page.text.trim();
      if (!pageText) continue;

      if (pageText.length <= chunkSize) {
        chunks.push({
          chunkIndex: globalIndex++,
          content: pageText,
          pageNumber: page.pageNumber,
          tokenCount: Math.ceil(pageText.length / 4),
        });
        continue;
      }

      // Recursive split
      const rawChunks = this.recursiveSplit(pageText, chunkSize, chunkOverlap);
      for (const piece of rawChunks) {
        if (piece.trim().length > 20) {
          chunks.push({
            chunkIndex: globalIndex++,
            content: piece.trim(),
            pageNumber: page.pageNumber,
            tokenCount: Math.ceil(piece.length / 4),
          });
        }
      }
    }

    return chunks;
  }

  private static recursiveSplit(
    text: string,
    chunkSize: number,
    chunkOverlap: number
  ): string[] {
    const separators = ['\n\n', '\n', '. ', '? ', '! ', '; ', ', ', ' '];
    return this.splitWithSeparators(text, chunkSize, chunkOverlap, separators);
  }

  private static splitWithSeparators(
    text: string,
    chunkSize: number,
    chunkOverlap: number,
    separators: string[]
  ): string[] {
    const finalChunks: string[] = [];

    // Find the highest-priority separator present in text
    let activeSeparator = separators[separators.length - 1];
    for (const sep of separators) {
      if (text.includes(sep)) {
        activeSeparator = sep;
        break;
      }
    }

    const parts = text.split(activeSeparator);
    let currentChunk = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const candidate = currentChunk ? currentChunk + activeSeparator + part : part;

      if (candidate.length <= chunkSize) {
        currentChunk = candidate;
      } else {
        if (currentChunk.length > 0) {
          finalChunks.push(currentChunk);
          // Calculate overlap for context continuity
          const overlapStart = Math.max(0, currentChunk.length - chunkOverlap);
          const overlapText = currentChunk.substring(overlapStart);
          currentChunk = overlapText + activeSeparator + part;
        } else {
          // If a single part is larger than chunkSize, break down further
          const nextSeparators = separators.slice(separators.indexOf(activeSeparator) + 1);
          if (nextSeparators.length > 0) {
            const subChunks = this.splitWithSeparators(part, chunkSize, chunkOverlap, nextSeparators);
            finalChunks.push(...subChunks);
          } else {
            finalChunks.push(part.substring(0, chunkSize));
          }
          currentChunk = '';
        }
      }
    }

    if (currentChunk.trim().length > 0) {
      finalChunks.push(currentChunk);
    }

    return finalChunks;
  }
}
