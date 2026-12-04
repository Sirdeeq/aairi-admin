import { create } from 'zustand';
import type { ThemeMode } from '@/types/auth';

const STORAGE_KEY = 'aairi-admin-theme';

function isTheme(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'dark-grey';
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.setAttribute('data-theme', theme);
}

interface ThemeState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'dark',
  setTheme: (theme) => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
    set({ theme });
  },
}));

export function initTheme() {
  const stored = localStorage.getItem(STORAGE_KEY);
  const theme: ThemeMode = isTheme(stored) ? stored : 'dark';
  applyTheme(theme);
  useThemeStore.setState({ theme });
}
