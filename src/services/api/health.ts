function getApiBaseUrl(): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
  return String(baseUrl).replace(/\/+$/, '');
}

export interface HealthPayload {
  status?: string;
  database?: string;
}

export class HealthCheckError extends Error {
  readonly kind: 'html' | 'invalid-json' | 'http' | 'timeout' | 'network' | 'config' | 'offline';
  readonly httpStatus?: number;

  constructor(message: string, kind: HealthCheckError['kind'], httpStatus?: number) {
    super(message);
    this.name = 'HealthCheckError';
    this.kind = kind;
    this.httpStatus = httpStatus;
  }
}

export function getHealthUrl(): string {
  const base = getApiBaseUrl();
  if (/\/api\/v1$/i.test(base)) return `${base}/health`;
  return `${base}/api/v1/health`;
}

export function healthTimeoutMs(): number {
  const raw = Number(import.meta.env.VITE_HEALTH_CHECK_TIMEOUT_MS);
  return Number.isFinite(raw) && raw >= 1000 ? raw : 10_000;
}

export function warmupWindowMs(): number {
  const raw = Number(import.meta.env.VITE_SERVER_WARMUP_TIMEOUT_MS);
  return Number.isFinite(raw) && raw >= 5000 ? raw : 120_000;
}

export function parseHealthResponse(status: number, contentType: string, raw: string): HealthPayload {
  const trimmed = raw.trim();
  const looksHtml = /^<!doctype html/i.test(trimmed) || /^<html/i.test(trimmed);
  const isJsonType = /json/i.test(contentType) || trimmed.startsWith('{');
  if (looksHtml || !isJsonType) {
    throw new HealthCheckError('The administration service is still starting.', 'html', status);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new HealthCheckError('Unexpected health response.', 'invalid-json', status);
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new HealthCheckError('Unexpected health response.', 'invalid-json', status);
  }
  const envelope = parsed as { success?: boolean; data?: HealthPayload; error?: { code?: string } };
  if (status === 200 && envelope.success && envelope.data?.database === 'connected') {
    return envelope.data;
  }
  if (status === 503 && envelope.error?.code === 'DB_UNAVAILABLE') {
    throw new HealthCheckError('Database is not ready.', 'http', 503);
  }
  throw new HealthCheckError('The administration service is not ready yet.', 'http', status);
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthPayload> {
  const response = await fetch(getHealthUrl(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    credentials: 'include',
    signal,
  });
  const raw = await response.text();
  return parseHealthResponse(response.status, response.headers.get('content-type') || '', raw);
}
