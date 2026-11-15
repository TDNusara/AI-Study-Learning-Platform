export type DocumentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface Document {
  id: string;
  userId: string;
  subjectId: string;
  title: string;
  fileName: string;
  fileKey: string;
  fileUrl: string;
  fileType: string;
  fileSizeBytes: number;
  pageCount: number;
  status: DocumentStatus;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  subject?: {
    id: string;
    name: string;
    colorCode: string;
  };
  _count?: {
    chunks: number;
    quizzes: number;
    flashcardSets: number;
    summaries: number;
  };
}

export interface UploadDocumentResponse {
  success: boolean;
  message: string;
  data: Document;
}
