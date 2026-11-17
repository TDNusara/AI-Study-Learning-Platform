import apiClient from './apiClient';
import {
  AnalyticsOverview,
  PerformanceHistoryPoint,
  SubjectMasteryItem,
  WeakTopic,
} from '../types/analytics';

export const analyticsService = {
  async getOverview(): Promise<AnalyticsOverview> {
    const res = await apiClient.get<{ success: boolean; data: AnalyticsOverview }>(
      '/analytics/overview'
    );
    return res.data.data;
  },

  async getPerformance(days = 30): Promise<PerformanceHistoryPoint[]> {
    const res = await apiClient.get<{ success: boolean; data: PerformanceHistoryPoint[] }>(
      '/analytics/performance',
      {
        params: { days },
      }
    );
    return res.data.data;
  },

  async getSubjectMastery(): Promise<SubjectMasteryItem[]> {
    const res = await apiClient.get<{ success: boolean; data: SubjectMasteryItem[] }>(
      '/analytics/subjects'
    );
    return res.data.data;
  },

  async getWeakTopics(): Promise<WeakTopic[]> {
    const res = await apiClient.get<{ success: boolean; data: WeakTopic[] }>(
      '/analytics/weak-topics'
    );
    return res.data.data;
  },
};
