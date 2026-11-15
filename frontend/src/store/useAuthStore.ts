import { create } from 'zustand';
import { User, LoginInput, RegisterInput } from '../types/auth';
import { authService } from '../services/authService';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (data: LoginInput) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  clearError: () => set({ error: null }),

  login: async (data: LoginInput) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(data);
      localStorage.setItem('cogni_access_token', response.accessToken);
      localStorage.setItem('cogni_refresh_token', response.refreshToken);
      localStorage.setItem('cogni_user', JSON.stringify(response.user));
      set({ user: response.user, isAuthenticated: true, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || 'Login failed', isLoading: false });
      throw err;
    }
  },

  register: async (data: RegisterInput) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register(data);
      localStorage.setItem('cogni_access_token', response.accessToken);
      localStorage.setItem('cogni_refresh_token', response.refreshToken);
      localStorage.setItem('cogni_user', JSON.stringify(response.user));
      set({ user: response.user, isAuthenticated: true, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || 'Registration failed', isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      const refreshToken = localStorage.getItem('cogni_refresh_token') || undefined;
      await authService.logout(refreshToken);
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('cogni_access_token');
      localStorage.removeItem('cogni_refresh_token');
      localStorage.removeItem('cogni_user');
      set({ user: null, isAuthenticated: false, isLoading: false, error: null });
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    const token = localStorage.getItem('cogni_access_token');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      const user = await authService.getMe();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (err) {
      localStorage.removeItem('cogni_access_token');
      localStorage.removeItem('cogni_refresh_token');
      localStorage.removeItem('cogni_user');
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
