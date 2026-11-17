import apiClient from './apiClient';
import { PlatformMetrics, AdminUserItem, AdminDocumentItem } from '../types/admin';

export const adminService = {
  async getMetrics(): Promise<PlatformMetrics> {
    const res = await apiClient.get<{ success: boolean; data: PlatformMetrics }>('/admin/metrics');
    return res.data.data;
  },

  async getUsers(page = 1, limit = 20, search?: string): Promise<{
    users: AdminUserItem[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const res = await apiClient.get<{
      success: boolean;
      data: { users: AdminUserItem[]; pagination: any };
    }>('/admin/users', {
      params: { page, limit, search: search || undefined },
    });
    return res.data.data;
  },

  async updateRole(userId: string, role: 'STUDENT' | 'ADMIN'): Promise<any> {
    const res = await apiClient.patch<{ success: boolean; data: any }>(
      `/admin/users/${userId}/role`,
      { role }
    );
    return res.data.data;
  },

  async deleteUser(userId: string): Promise<any> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(
      `/admin/users/${userId}`
    );
    return res.data;
  },

  async getDocuments(page = 1, limit = 20, status?: string): Promise<{
    documents: AdminDocumentItem[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const res = await apiClient.get<{
      success: boolean;
      data: { documents: AdminDocumentItem[]; pagination: any };
    }>('/admin/documents', {
      params: { page, limit, status: status || undefined },
    });
    return res.data.data;
  },

  async reindexDocument(documentId: string): Promise<any> {
    const res = await apiClient.post<{ success: boolean; message: string }>(
      `/admin/documents/${documentId}/reindex`
    );
    return res.data;
  },
};
