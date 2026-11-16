import apiClient from './apiClient';
import { Quiz, QuizAttempt, GenerateQuizParams } from '../types/learning';

export const quizService = {
  async generateQuiz(params: GenerateQuizParams): Promise<Quiz> {
    const res = await apiClient.post<{ success: boolean; data: Quiz }>('/quizzes/generate', params);
    return res.data.data;
  },

  async getQuizzes(subjectId?: string): Promise<Quiz[]> {
    const res = await apiClient.get<{ success: boolean; data: Quiz[] }>('/quizzes', {
      params: subjectId ? { subjectId } : undefined,
    });
    return res.data.data;
  },

  async getQuizById(id: string): Promise<Quiz> {
    const res = await apiClient.get<{ success: boolean; data: Quiz }>(`/quizzes/${id}`);
    return res.data.data;
  },

  async submitAttempt(
    quizId: string,
    data: { timeSpentSec: number; answers: { questionId: string; selectedOption?: string }[] }
  ): Promise<QuizAttempt> {
    const res = await apiClient.post<{ success: boolean; data: QuizAttempt }>(
      `/quizzes/${quizId}/submit`,
      data
    );
    return res.data.data;
  },

  async getAttemptById(quizId: string, attemptId: string): Promise<QuizAttempt> {
    const res = await apiClient.get<{ success: boolean; data: QuizAttempt }>(
      `/quizzes/${quizId}/attempts/${attemptId}`
    );
    return res.data.data;
  },
};
