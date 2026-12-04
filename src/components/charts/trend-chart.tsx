import type { BarItem } from '@/components/charts/bar-list';

interface Point {
  day: string;
  total: number;
}

export function TrendChart({ points, empty }: { points: Point[]; empty: string }) {
  if (points.length === 0) {
    return <p className="py-8 text-center text-sm text-fg-secondary">{empty}</p>;
  }
  const max = Math.max(1, ...points.map((point) => point.total));
  const items: BarItem[] = points.map((point) => ({
    label: String(point.day).slice(5, 10),
    total: point.total,
  }));

  return (
    <div className="flex h-40 items-end gap-1">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <div
            className="w-full rounded-sm bg-primary/80"
            style={{ height: `${Math.max(4, (item.total / max) * 100)}%` }}
            title={`${item.label}: ${item.total}`}
          />
          <span className="hidden text-[10px] text-fg-secondary sm:block">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
