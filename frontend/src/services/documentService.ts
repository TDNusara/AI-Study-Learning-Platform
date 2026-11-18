import { apiClient } from './apiClient';
import { Document, UploadDocumentResponse } from '../types/document';

export type DocumentItem = Document;
export * from '../types/document';

export const documentService = {
  async getAll(subjectId?: string): Promise<Document[]> {
    const params = subjectId ? { subjectId } : {};
    const res = await apiClient.get<{ success: boolean; data: Document[] }>('/documents', { params });
    return res.data.data;
  },

  async getDocuments(subjectId?: string): Promise<Document[]> {
    return this.getAll(subjectId);
  },

  async getById(id: string): Promise<Document> {
    const res = await apiClient.get<{ success: boolean; data: Document }>(`/documents/${id}`);
    return res.data.data;
  },

  async upload(
    file: File,
    subjectId: string,
    title?: string,
    onUploadProgress?: (progressEventPct: number) => void
  ): Promise<Document> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('subjectId', subjectId);
    if (title) {
      formData.append('title', title);
    }

    const res = await apiClient.post<UploadDocumentResponse>('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onUploadProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(percent);
        }
      },
    });

    return res.data.data;
  },

  async download(id: string, fileName: string): Promise<void> {
    const response = await apiClient.get(`/documents/${id}/download`, {
      responseType: 'blob',
    });

    // Create an ephemeral object URL and trigger download in browser
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/documents/${id}`);
  },

  async reprocess(id: string): Promise<void> {
    await apiClient.post(`/documents/${id}/process`);
  },
};
