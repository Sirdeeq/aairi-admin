import { useEffect, type ReactNode } from 'react';
import { serverReadiness } from '@/services/api/serverReadiness';

export function ServerReadinessProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    serverReadiness.startWarmup();
  }, []);
  return children;
}
