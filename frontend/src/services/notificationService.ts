import apiClient from './apiClient';
import { AppNotification } from '../types/analytics';

export const notificationService = {
  async getNotifications(): Promise<{ notifications: AppNotification[]; unreadCount: number }> {
    const res = await apiClient.get<{
      success: boolean;
      data: { notifications: AppNotification[]; unreadCount: number };
    }>('/notifications');
    return res.data.data;
  },

  async markAsRead(id: string): Promise<void> {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.post('/notifications/read-all');
  },
};
