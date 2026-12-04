import { cn } from '@/lib/utils';

export function AairiLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <img
      src="/branding/aairi-logo.jpeg"
      alt="AAIRI"
      className={cn(
        'bg-logo-surface object-contain',
        compact ? 'h-8 w-8 rounded-sm' : 'h-8 w-auto max-w-[9rem] rounded-sm',
        className,
      )}
    />
  );
}
