import apiClient from './apiClient';
import {
  Flashcard,
  FlashcardSetSummary,
  FlashcardSetDetail,
  GenerateFlashcardsParams,
} from '../types/learning';

export const flashcardService = {
  async generateSet(params: GenerateFlashcardsParams): Promise<FlashcardSetDetail> {
    const res = await apiClient.post<{ success: boolean; data: FlashcardSetDetail }>(
      '/flashcards/generate',
      params
    );
    return res.data.data;
  },

  async getSets(subjectId?: string): Promise<FlashcardSetSummary[]> {
    const res = await apiClient.get<{ success: boolean; data: FlashcardSetSummary[] }>(
      '/flashcards/sets',
      {
        params: subjectId ? { subjectId } : undefined,
      }
    );
    return res.data.data;
  },

  async getSetById(id: string): Promise<FlashcardSetDetail> {
    const res = await apiClient.get<{ success: boolean; data: FlashcardSetDetail }>(
      `/flashcards/sets/${id}`
    );
    return res.data.data;
  },

  async getDueCards(setId?: string, subjectId?: string): Promise<Flashcard[]> {
    const res = await apiClient.get<{ success: boolean; data: Flashcard[] }>('/flashcards/due', {
      params: { setId, subjectId },
    });
    return res.data.data;
  },

  async reviewCard(flashcardId: string, rating: number): Promise<Flashcard> {
    const res = await apiClient.post<{ success: boolean; data: Flashcard }>(
      '/flashcards/review',
      {
        flashcardId,
        rating,
      }
    );
    return res.data.data;
  },
};
