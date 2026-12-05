import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-[11px] leading-relaxed text-muted">{children}</p>;
}

export function SectionCard({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-xl border border-border bg-surface p-5', className)}>
      {title ? (
        <div className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">{title}</p>
          {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1.5 text-xs font-medium',
        active ? 'border-primary bg-selected text-primary' : 'border-border text-fg-secondary hover:bg-hover',
      )}
    >
      {children}
    </button>
  );
}

export function moneyTone(status: string): 'success' | 'warning' | 'error' | 'neutral' | 'info' {
  if (['paid', 'verified', 'approved', 'published'].includes(status)) return 'success';
  if (['failed', 'rejected', 'cancelled'].includes(status)) return 'error';
  if (['unpaid', 'overdue', 'draft', 'awaiting_verification', 'under_review'].includes(status)) return 'warning';
  if (['partially_paid', 'pending'].includes(status)) return 'info';
  return 'neutral';
}
