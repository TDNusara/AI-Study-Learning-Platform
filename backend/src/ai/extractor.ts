// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse');
import mammoth from 'mammoth';
import AdmZip from 'adm-zip';

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ExtractionResult {
  pages: ExtractedPage[];
  totalPages: number;
  totalLength: number;
}

export class DocumentExtractor {
  /**
   * Extracts text and page structure based on file extension
   */
  static async extract(fileBuffer: Buffer, fileType: string): Promise<ExtractionResult> {
    const ext = fileType.toLowerCase().replace('.', '');

    switch (ext) {
      case 'pdf':
        return this.extractFromPdf(fileBuffer);
      case 'docx':
      case 'doc':
        return this.extractFromDocx(fileBuffer);
      case 'pptx':
      case 'ppt':
        return this.extractFromPptx(fileBuffer);
      case 'txt':
      default:
        return this.extractFromTxt(fileBuffer);
    }
  }

  private static async extractFromPdf(buffer: Buffer): Promise<ExtractionResult> {
    const pages: ExtractedPage[] = [];

    try {
      // 1. Check for pdf-parse v2 (PDFParse class)
      const pdfParseModule = require('pdf-parse');
      const PDFParseClass = pdfParseModule.PDFParse || pdfParseModule.default?.PDFParse;

      if (PDFParseClass) {
        const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
        const parser = new PDFParseClass(uint8);
        await parser.load();
        const textResult = await parser.getText();

        if (textResult && Array.isArray(textResult.pages) && textResult.pages.length > 0) {
          for (let i = 0; i < textResult.pages.length; i++) {
            const p = textResult.pages[i];
            const rawText = typeof p === 'string' ? p : p.text || '';
            const cleaned = this.cleanText(rawText);
            if (cleaned.length > 0) {
              pages.push({
                pageNumber: p.num ?? (i + 1),
                text: cleaned,
              });
            }
          }
        }

        if (pages.length === 0 && textResult.text) {
          const cleaned = this.cleanText(textResult.text);
          if (cleaned.length > 0) {
            pages.push({ pageNumber: 1, text: cleaned });
          }
        }

        const totalPages = Math.max(pages.length, textResult.total || 1);
        const totalLength = pages.reduce((sum, p) => sum + p.text.length, 0);

        return { pages, totalPages, totalLength };
      }

      // 2. Fallback for legacy v1 function if present
      if (typeof pdfParseModule === 'function') {
        const data = await pdfParseModule(buffer);
        if (data.text) {
          const cleaned = this.cleanText(data.text);
          pages.push({ pageNumber: 1, text: cleaned });
        }
        return {
          pages,
          totalPages: data.numpages || 1,
          totalLength: pages.reduce((sum, p) => sum + p.text.length, 0),
        };
      }
    } catch (err: any) {
      console.error('PDF parsing error in DocumentExtractor:', err);
      throw new Error(`PDF text extraction failed: ${err.message || 'Corrupt or unreadable PDF'}`);
    }

    return { pages, totalPages: pages.length || 1, totalLength: 0 };
  }

  private static async extractFromDocx(buffer: Buffer): Promise<ExtractionResult> {
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = this.cleanText(result.value);

    // Approximate pages by ~3000 chars per standard page
    const pageSize = 3000;
    const pages: ExtractedPage[] = [];
    let pageNum = 1;

    for (let i = 0; i < cleaned.length; i += pageSize) {
      const pageText = cleaned.substring(i, i + pageSize);
      if (pageText.trim().length > 0) {
        pages.push({ pageNumber: pageNum++, text: pageText });
      }
    }

    if (pages.length === 0) {
      pages.push({ pageNumber: 1, text: cleaned });
    }

    return {
      pages,
      totalPages: pages.length,
      totalLength: cleaned.length,
    };
  }

  private static async extractFromPptx(buffer: Buffer): Promise<ExtractionResult> {
    const pages: ExtractedPage[] = [];

    try {
      const zip = new AdmZip(buffer);
      const zipEntries = zip.getEntries();

      // Find slide entries e.g. ppt/slides/slide1.xml, slide2.xml...
      const slideEntries = zipEntries
        .filter((entry) => entry.entryName.startsWith('ppt/slides/slide') && entry.entryName.endsWith('.xml'))
        .sort((a, b) => {
          const numA = parseInt(a.entryName.replace(/\D/g, ''), 10) || 0;
          const numB = parseInt(b.entryName.replace(/\D/g, ''), 10) || 0;
          return numA - numB;
        });

      slideEntries.forEach((slide, idx) => {
        const xml = slide.getData().toString('utf8');
        // Extract text between <a:t>...</a:t> tags
        const textMatches = xml.match(/<a:t[^>]*>(.*?)<\/a:t>/g) || [];
        const slideText = textMatches
          .map((tag) => tag.replace(/<\/?a:t[^>]*>/g, ''))
          .join(' ');

        const cleaned = DocumentExtractor.cleanText(slideText);
        if (cleaned.length > 0) {
          pages.push({ pageNumber: idx + 1, text: cleaned });
        }
      });
    } catch (e) {
      console.warn('PPTX zip parsing fallback to raw text extraction', e);
    }

    if (pages.length === 0) {
      const raw = buffer.toString('utf8');
      const cleaned = this.cleanText(raw.replace(/[^\x20-\x7E\n]/g, ''));
      pages.push({ pageNumber: 1, text: cleaned });
    }

    return {
      pages,
      totalPages: pages.length,
      totalLength: pages.reduce((sum, p) => sum + p.text.length, 0),
    };
  }

  private static async extractFromTxt(buffer: Buffer): Promise<ExtractionResult> {
    const text = buffer.toString('utf8');
    const cleaned = this.cleanText(text);

    return {
      pages: [{ pageNumber: 1, text: cleaned }],
      totalPages: 1,
      totalLength: cleaned.length,
    };
  }

  private static cleanText(raw: string): string {
    return raw
      .replace(/\r\n/g, '\n')
      .replace(/\t/g, ' ')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '') // remove non-printable ASCII
      .replace(/[ ]{2,}/g, ' ') // collapse multi-spaces
      .replace(/\n{3,}/g, '\n\n') // collapse multi-newlines
      .trim();
  }
}
