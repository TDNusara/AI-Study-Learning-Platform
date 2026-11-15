import { apiClient } from './apiClient';
import { AuthResponse, LoginInput, RegisterInput, User } from '../types/auth';

export const authService = {
  async register(data: RegisterInput): Promise<AuthResponse> {
    const res = await apiClient.post<{ success: boolean; data: AuthResponse }>('/auth/register', data);
    return res.data.data;
  },

  async login(data: LoginInput): Promise<AuthResponse> {
    const res = await apiClient.post<{ success: boolean; data: AuthResponse }>('/auth/login', data);
    return res.data.data;
  },

  async logout(refreshToken?: string): Promise<void> {
    await apiClient.post('/auth/logout', { refreshToken });
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<{ success: boolean; data: User }>('/auth/me');
    return res.data.data;
  },
};
