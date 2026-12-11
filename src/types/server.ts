export type ServerStatus =
  | 'idle'
  | 'checking'
  | 'warming'
  | 'ready'
  | 'degraded'
  | 'unavailable'
  | 'offline';

export type DatabaseStatus = 'connected' | 'disconnected' | 'unknown';

export interface ReadinessSnapshot {
  status: ServerStatus;
  ready: boolean;
  lastSuccessAt: number | null;
  attemptCount: number;
  lastLatencyMs: number | null;
  lastError: string | null;
  database: DatabaseStatus;
}
