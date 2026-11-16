import { apiClient } from './apiClient';
import { AskQuestionInput, AskQuestionResponse, Conversation } from '../types/chat';

export const aiService = {
  async askQuestion(input: AskQuestionInput): Promise<AskQuestionResponse> {
    const res = await apiClient.post<{ success: boolean; data: AskQuestionResponse }>('/ai/chat', input);
    return res.data.data;
  },

  async getConversations(): Promise<Conversation[]> {
    const res = await apiClient.get<{ success: boolean; data: Conversation[] }>('/ai/conversations');
    return res.data.data;
  },

  async getConversationById(id: string): Promise<Conversation> {
    const res = await apiClient.get<{ success: boolean; data: Conversation }>(`/ai/conversations/${id}`);
    return res.data.data;
  },

  async deleteConversation(id: string): Promise<void> {
    await apiClient.delete(`/ai/conversations/${id}`);
  },
};
