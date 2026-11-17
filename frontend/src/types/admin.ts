export interface PlatformMetrics {
  users: {
    total: number;
    students: number;
    admins: number;
  };
  content: {
    subjects: number;
    documents: number;
    completedDocs: number;
    failedDocs: number;
    chunks: number;
    storageSizeBytes: number;
    storageSizeMB: number;
  };
  learning: {
    quizzes: number;
    quizAttempts: number;
    flashcardSets: number;
    flashcards: number;
    flashcardReviews: number;
  };
  system: {
    status: string;
    database: string;
    vectorStore: string;
  };
}

export interface AdminUserItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'STUDENT' | 'ADMIN';
  avatarUrl?: string | null;
  isVerified: boolean;
  createdAt: string;
  _count: {
    subjects: number;
    documents: number;
    quizzes: number;
    quizAttempts: number;
    flashcardSets: number;
  };
}

export interface AdminDocumentItem {
  id: string;
  title: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: string;
  pageCount: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage?: string | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  subject: {
    id: string;
    name: string;
    colorCode: string;
  };
  _count: {
    chunks: number;
  };
}
