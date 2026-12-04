import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';

export function Avatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <AvatarPrimitive.Root
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-selected text-xs font-semibold text-primary',
        className,
      )}
    >
      <AvatarPrimitive.Fallback delayMs={0}>{initials || 'A'}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
