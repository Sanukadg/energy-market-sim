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

const readSession = () => ({
  token: localStorage.getItem('token'),
  role: localStorage.getItem('role') as UserRole | null,
  plantId: localStorage.getItem('plantId'),
  plantName: localStorage.getItem('plantName'),
});

// The session is read before the first render, so a refresh keeps its page
// instead of bouncing through /login to the dashboard.
export const useAuthStore = create<AuthStore>((set) => ({
  ...readSession(),

  hydrate: () => set(readSession()),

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
