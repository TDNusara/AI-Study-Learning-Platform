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

    // Custom pager function for pdf-parse to split by page
    let currentPage = 1;
    const pager = (pageData: any) => {
      const text = pageData.getTextContent().then((textContent: any) => {
        let lastY, textStr = '';
        for (const item of textContent.items) {
          if (lastY == item.transform[5] || !lastY) {
            textStr += item.str;
          } else {
            textStr += '\n' + item.str;
          }
          lastY = item.transform[5];
        }

        const cleaned = DocumentExtractor.cleanText(textStr);
        if (cleaned.length > 0) {
          pages.push({ pageNumber: currentPage, text: cleaned });
        }
        currentPage++;
        return textStr;
      });
      return text;
    };

    const data = await pdfParse(buffer, { pager });

    // Fallback if custom pager did not populate
    if (pages.length === 0 && data.text) {
      const fullCleaned = this.cleanText(data.text);
      pages.push({ pageNumber: 1, text: fullCleaned });
    }

    const totalPages = Math.max(pages.length, data.numpages || 1);
    const totalLength = pages.reduce((sum, p) => sum + p.text.length, 0);

    return { pages, totalPages, totalLength };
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
