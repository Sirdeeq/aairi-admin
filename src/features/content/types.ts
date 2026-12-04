export type ContentType = 'article' | 'announcement' | 'press_release' | 'gallery' | 'video' | 'document';
export type ContentStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'scheduled'
  | 'unpublished'
  | 'archived'
  | 'trashed';

export interface ContentItem {
  id: number;
  title: string;
  slug: string;
  contentType: ContentType;
  categoryId: number | null;
  categoryName: string | null;
  authorId: number | null;
  authorName: string | null;
  status: ContentStatus;
  publishedRevisionId: number | null;
  draftRevisionId: number | null;
  featuredImageId: number | null;
  isFeatured: boolean;
  featuredOrder: number;
  homepageVisible: boolean;
  searchVisible: boolean;
  programmeCycle: string | null;
  publishedAt: string | null;
  scheduledAt: string | null;
  rowVersion: number;
  createdAt: string;
  updatedAt: string;
  excerpt?: string | null;
}

export interface ContentListResponse {
  items: ContentItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ContentOverview {
  totals: {
    total: number;
    published: number;
    drafts: number;
    scheduled: number;
    unpublished: number;
    pendingReview: number;
    archived: number;
    trashed: number;
    featured: number;
    mediaAssets: number;
  };
  recent: ContentItem[];
  upcoming: ContentItem[];
  awaitingReview: ContentItem[];
}

export interface MediaAsset {
  id: number;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  altText: string | null;
  caption: string | null;
  credit: string | null;
  visibility: 'private' | 'public';
  createdAt: string;
}

export const CONTENT_TYPE_LABEL: Record<ContentType, string> = {
  article: 'Blog article',
  announcement: 'Announcement',
  press_release: 'Press release',
  gallery: 'Photo gallery',
  video: 'Video',
  document: 'Document',
};

export const STATUS_TONE: Record<ContentStatus, 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'brand'> = {
  draft: 'neutral',
  pending_review: 'warning',
  published: 'success',
  scheduled: 'info',
  unpublished: 'neutral',
  archived: 'neutral',
  trashed: 'error',
};
