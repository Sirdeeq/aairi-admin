import { useToastStore } from '@/stores/toastStore';
import { cn } from '@/lib/utils';

export function Toaster() {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100%-2rem)] flex-col gap-2">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={cn(
            'pointer-events-auto rounded-md border border-border bg-surface-elevated p-3 text-left shadow-[var(--shadow-md)]',
            item.tone === 'success' && 'border-success/40',
            item.tone === 'error' && 'border-error/40',
          )}
          onClick={() => dismiss(item.id)}
        >
          <p className="text-sm font-medium">{item.title}</p>
          {item.description ? <p className="mt-0.5 text-xs text-fg-secondary">{item.description}</p> : null}
        </button>
      ))}
    </div>
  );
}
