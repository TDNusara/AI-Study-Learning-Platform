export interface Citation {
  documentId: string;
  title: string;
  pageNumber: number | null;
  snippet: string;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: 'USER' | 'ASSISTANT';
  content: string;
  citations?: Citation[] | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  subjectId?: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
  subject?: {
    id: string;
    name: string;
    colorCode: string;
  } | null;
  messages?: Message[];
}

export interface AskQuestionInput {
  conversationId?: string;
  subjectId?: string;
  documentId?: string;
  question: string;
}

export interface AskQuestionResponse {
  conversationId: string;
  messageId: string;
  answer: string;
  citations: Citation[];
}
