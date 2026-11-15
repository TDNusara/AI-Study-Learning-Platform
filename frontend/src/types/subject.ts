export interface Subject {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  colorCode: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    documents: number;
    quizzes: number;
    flashcardSets: number;
  };
}

export interface CreateSubjectInput {
  name: string;
  description?: string;
  colorCode?: string;
}

export interface UpdateSubjectInput {
  name?: string;
  description?: string;
  colorCode?: string;
}
