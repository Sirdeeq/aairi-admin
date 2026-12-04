import type { ThemeMode } from '@/types/auth';

export function isTheme(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'dark-grey';
}
