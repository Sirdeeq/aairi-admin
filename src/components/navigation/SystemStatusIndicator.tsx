import { adminStatusLabel, useServerReadiness } from '@/hooks/useServerReadiness';
import { cn } from '@/lib/utils';

export function SystemStatusIndicator() {
  const { status, ready, retry } = useServerReadiness();
  const label = adminStatusLabel(status, ready);

  return (
    <button
      type="button"
      onClick={() => void retry()}
      title="System status. Click to retry the connection."
      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide"
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          ready ? 'bg-success' : status === 'degraded' ? 'bg-warning' : status === 'offline' || status === 'unavailable' ? 'bg-error' : 'bg-info',
        )}
        aria-hidden="true"
      />
      <span className="text-fg-secondary">{label}</span>
    </button>
  );
}
