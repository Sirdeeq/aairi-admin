import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Kpi({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn('border-b border-r border-border px-4 py-3', className)}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-secondary">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 overflow-hidden rounded-md border border-border bg-surface sm:grid-cols-4">{children}</div>;
}
