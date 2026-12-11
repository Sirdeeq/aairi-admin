import { useSyncExternalStore } from 'react';
import { serverReadiness } from '@/services/api/serverReadiness';

export function useServerReadiness() {
  const snapshot = useSyncExternalStore(
    (listener) => serverReadiness.subscribe(listener),
    () => serverReadiness.getSnapshot(),
    () => serverReadiness.getSnapshot(),
  );

  return {
    ...snapshot,
    retry: () => serverReadiness.retry(),
    ensureReady: (options?: { force?: boolean }) => serverReadiness.ensureReady(options),
  };
}

export function adminStatusLabel(status: string, ready: boolean) {
  if (ready) return 'Operational';
  if (status === 'checking') return 'Connecting';
  if (status === 'warming') return 'Starting';
  if (status === 'degraded') return 'Degraded';
  if (status === 'offline') return 'Offline';
  if (status === 'unavailable') return 'Unavailable';
  return 'Connecting';
}
