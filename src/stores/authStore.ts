import { create } from 'zustand';
import type { AdminUser } from '@/types/auth';

interface AuthState {
  user: AdminUser | null;
  ready: boolean;
  setUser: (user: AdminUser | null) => void;
  setReady: (ready: boolean) => void;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  ready: false,
  setUser: (user) => set({ user }),
  setReady: (ready) => set({ ready }),
  hasPermission: (permission) => get().user?.permissions.includes(permission) ?? false,
}));
