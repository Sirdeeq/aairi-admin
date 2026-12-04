import { apiRequest } from '@/services/api/client';
import type { AdminUser } from '@/types/auth';

export function login(email: string, password: string) {
  return apiRequest<{ user: AdminUser }>('/admin/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function logout() {
  return apiRequest<{ loggedOut: boolean }>('/admin/auth/logout', { method: 'POST' });
}

export function refreshSession() {
  return apiRequest<{ user: AdminUser }>('/admin/auth/refresh', { method: 'POST' });
}

export function fetchMe() {
  return apiRequest<{ user: AdminUser }>('/admin/auth/me');
}

export function forgotPassword(email: string) {
  return apiRequest<{ message: string; resetToken?: string }>('/admin/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export function resetPassword(token: string, password: string) {
  return apiRequest<{ reset: boolean }>('/admin/auth/reset-password', {
    method: 'POST',
    body: { token, password },
  });
}

export function activateAccount(token: string, password: string) {
  return apiRequest<{ activated: boolean }>('/admin/auth/activate', {
    method: 'POST',
    body: { token, password },
  });
}
