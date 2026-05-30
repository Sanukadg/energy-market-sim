import { create } from 'zustand';
import { authApi } from '../services/api';
import type { UserRole } from '../types';

interface AuthStore {
  token: string | null;
  role: UserRole | null;
  plantId: string | null;
  plantName: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  token: null,
  role: null,
  plantId: null,
  plantName: null,

  hydrate: () => {
    set({
      token: localStorage.getItem('token'),
      role: localStorage.getItem('role') as UserRole | null,
      plantId: localStorage.getItem('plantId'),
      plantName: localStorage.getItem('plantName'),
    });
  },

  login: async (username, password) => {
    const res = await authApi.login(username, password);
    localStorage.setItem('token', res.token);
    localStorage.setItem('role', res.role);
    if (res.plantId) localStorage.setItem('plantId', res.plantId);
    if (res.plantName) localStorage.setItem('plantName', res.plantName);
    set({ token: res.token, role: res.role, plantId: res.plantId, plantName: res.plantName });
  },

  logout: () => {
    localStorage.clear();
    set({ token: null, role: null, plantId: null, plantName: null });
  },
}));
