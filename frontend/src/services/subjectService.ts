import { apiClient } from './apiClient';
import { Subject, CreateSubjectInput, UpdateSubjectInput } from '../types/subject';

export * from '../types/subject';

export const subjectService = {
  async getAll(): Promise<Subject[]> {
    const res = await apiClient.get<{ success: boolean; data: Subject[] }>('/subjects');
    return res.data.data;
  },

  async getById(id: string): Promise<Subject> {
    const res = await apiClient.get<{ success: boolean; data: Subject }>(`/subjects/${id}`);
    return res.data.data;
  },

  async create(data: CreateSubjectInput): Promise<Subject> {
    const res = await apiClient.post<{ success: boolean; data: Subject }>('/subjects', data);
    return res.data.data;
  },

  async update(id: string, data: UpdateSubjectInput): Promise<Subject> {
    const res = await apiClient.put<{ success: boolean; data: Subject }>(`/subjects/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/subjects/${id}`);
  },
};
