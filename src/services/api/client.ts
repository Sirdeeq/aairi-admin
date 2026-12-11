import type { ApiErrorBody, ApiSuccessBody } from '@/types/auth';
import { serverReadiness } from '@/services/api/serverReadiness';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export function getApiBaseUrl(): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
  return baseUrl.replace(/\/+$/, '');
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    const ready = await serverReadiness.ensureReady();
    if (!ready) {
      throw new ApiClientError(
        'The administration service is not ready. Your work has not been submitted. Please retry.',
        503,
        'BACKEND_NOT_READY',
      );
    }
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessBody<T>
    | ApiErrorBody
    | null;

  if (!response.ok || !payload || !('success' in payload) || !payload.success) {
    const error = payload && 'error' in payload ? payload.error : null;
    throw new ApiClientError(
      error?.message ?? `Request failed (${response.status})`,
      response.status,
      error?.code ?? 'REQUEST_FAILED',
    );
  }

  return payload.data;
}
