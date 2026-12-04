import { Monitor, Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/features/theme/useThemeStore';
import { Button } from '@/components/ui/button';
import type { ThemeMode } from '@/types/auth';
import { cn } from '@/lib/utils';

const OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'dark-grey', label: 'Dark grey', icon: Monitor },
];

export function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <div className="inline-flex rounded-md border border-border p-0.5" role="group" aria-label="Theme">
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;
        return (
          <Button
            key={option.value}
            type="button"
            size="icon"
            variant="ghost"
            aria-label={option.label}
            aria-pressed={active}
            className={cn('h-8 w-8', active && 'bg-selected text-primary')}
            onClick={() => setTheme(option.value)}
          >
            <Icon className="h-4 w-4" />
          </Button>
        );
      })}
    </div>
  );
}
