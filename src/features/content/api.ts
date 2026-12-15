import { getApiBaseUrl, apiRequest } from '@/services/api/client';
import type { ContentListResponse, ContentOverview, ContentType, MediaAsset } from './types';

export function listContent(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.set(key, String(value));
  });
  return apiRequest<ContentListResponse>(`/admin/content?${query.toString()}`);
}

export function getOverview() {
  return apiRequest<ContentOverview>('/admin/content/overview');
}

export function getContent(id: number) {
  return apiRequest<{
    item: ContentListResponse['items'][number];
    tags: { id: number; name: string }[];
    revisions: { id: number; revision_number: number; title: string; created_at: string; created_by_name?: string }[];
    draft: {
      title: string;
      excerpt: string | null;
      bodyJson: unknown;
      seo: Record<string, string>;
      payload: Record<string, unknown>;
    } | null;
    attachments?: { assetId: number; usageType: string }[];
  }>(`/admin/content/${id}`);
}

export function saveContent(body: Record<string, unknown>, id?: number) {
  return apiRequest<{ item: { id: number; rowVersion?: number } }>(id ? `/admin/content/${id}` : '/admin/content', {
    method: id ? 'PATCH' : 'POST',
    body,
  });
}

export function contentAction(id: number, action: string, body?: Record<string, unknown>) {
  return apiRequest<{ item?: { id: number; rowVersion?: number; status?: string } }>(
    `/admin/content/${id}/${action}`,
    { method: 'POST', body },
  );
}

export function trashContent(id: number) {
  return apiRequest(`/admin/content/${id}`, { method: 'DELETE' });
}

export function listCategories() {
  return apiRequest<{ items: { id: number; name: string; slug: string }[] }>('/admin/content/categories');
}

export function createCategory(name: string) {
  return apiRequest('/admin/content/categories', { method: 'POST', body: { name } });
}

export function listTags() {
  return apiRequest<{ items: { id: number; name: string }[] }>('/admin/content/tags');
}

export function listMedia(params: Record<string, string | number | undefined> = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.set(key, String(value));
  });
  return apiRequest<{ items: MediaAsset[]; total: number }>(`/admin/content/media?${query.toString()}`);
}

export async function uploadMedia(file: File, meta: { altText?: string; caption?: string; credit?: string } = {}) {
  const base = getApiBaseUrl();
  const form = new FormData();
  form.append('file', file);
  if (meta.altText) form.append('altText', meta.altText);
  if (meta.caption) form.append('caption', meta.caption);
  if (meta.credit) form.append('credit', meta.credit);
  const response = await fetch(`${base}/admin/content/media/upload`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  const payload = await response.json();
  if (!response.ok || !payload.success) {
    throw new Error(payload?.error?.message || 'Upload failed');
  }
  return payload.data.item as MediaAsset;
}

export function emptyDoc() {
  return { type: 'doc', content: [{ type: 'paragraph' }] };
}

export function defaultType(pathname: string): ContentType | undefined {
  if (pathname.includes('articles')) return 'article';
  if (pathname.includes('announcements')) return 'announcement';
  if (pathname.includes('press')) return 'press_release';
  if (pathname.includes('galleries')) return 'gallery';
  if (pathname.includes('videos')) return 'video';
  if (pathname.includes('documents')) return 'document';
  return undefined;
}
