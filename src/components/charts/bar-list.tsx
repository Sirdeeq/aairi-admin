import { cn } from '@/lib/utils';

export interface BarItem {
  label: string;
  total: number;
}

export function BarList({ items, empty }: { items: BarItem[]; empty: string }) {
  const max = Math.max(0, ...items.map((item) => item.total));
  if (items.length === 0 || max === 0) {
    return <p className="py-8 text-center text-sm text-fg-secondary">{empty}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-fg">{item.label.replaceAll('_', ' ')}</span>
            <span className="tabular text-fg-secondary">{item.total}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-hover">
            <div
              className={cn('h-full rounded-full bg-primary')}
              style={{ width: `${Math.max(6, (item.total / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
