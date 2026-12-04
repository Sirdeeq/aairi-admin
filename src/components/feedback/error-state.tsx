import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export function ErrorState({
  title = 'Unable to load this view',
  description,
  onRetry,
  action,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <AlertCircle className="h-8 w-8 text-error" aria-hidden />
      <h2 className="mt-4 font-display text-base font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-fg-secondary">{description}</p>
      {onRetry ? (
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : (
        action
      )}
    </div>
  );
}
