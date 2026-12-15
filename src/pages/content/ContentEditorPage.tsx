import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, FileText, Image, Newspaper, ScrollText, Video } from 'lucide-react';
import { contentAction, emptyDoc, getContent, listCategories, saveContent, uploadMedia } from '@/features/content/api';
import { CONTENT_TYPE_LABEL, type ContentType } from '@/features/content/types';
import { RichTextEditor } from '@/features/content/RichTextEditor';
import { MediaDropzone } from '@/features/content/MediaDropzone';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/stores/toastStore';
import { ApiClientError, getApiBaseUrl } from '@/services/api/client';
import { cn } from '@/lib/utils';

const MAX_GALLERY_IMAGES = 20;

const TYPE_META: Array<{ value: ContentType; icon: typeof Newspaper; hint: string }> = [
  { value: 'article', icon: Newspaper, hint: 'Long-form newsroom story' },
  { value: 'announcement', icon: ScrollText, hint: 'Short official update' },
  { value: 'press_release', icon: FileText, hint: 'Media statement' },
  { value: 'gallery', icon: Image, hint: 'Photo set with a cover' },
  { value: 'video', icon: Video, hint: 'YouTube, Vimeo or upload' },
  { value: 'document', icon: FileText, hint: 'Downloadable file note' },
];

function FieldHint({ children }: { children: string }) {
  return <p className="mt-1 text-[11px] leading-relaxed text-muted">{children}</p>;
}

function utcInputValue(date: Date) {
  return date.toISOString().slice(0, 16);
}

function parseUtcInput(value: string) {
  return new Date(`${value}:00.000Z`);
}

function futureUtcMin() {
  return utcInputValue(new Date(Date.now() + 60_000));
}

export function ContentEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = id === 'new' || !id;
  const numericId = isNew ? undefined : Number(id);

  const existing = useQuery({
    queryKey: ['cms-item', numericId],
    queryFn: () => getContent(numericId!),
    enabled: Boolean(numericId),
  });
  const categories = useQuery({ queryKey: ['cms-categories'], queryFn: listCategories });

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [contentType, setContentType] = useState<ContentType>((params.get('type') as ContentType) || 'article');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [bodyJson, setBodyJson] = useState<Record<string, unknown>>(emptyDoc());
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [homepageVisible, setHomepageVisible] = useState(false);
  const [featuredImageId, setFeaturedImageId] = useState<number | null>(null);
  const [galleryImageIds, setGalleryImageIds] = useState<number[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoAssetId, setVideoAssetId] = useState<number | null>(null);
  const [documentNote, setDocumentNote] = useState('');
  const [documentAssetId, setDocumentAssetId] = useState<number | null>(null);
  const [documentFileName, setDocumentFileName] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [saveState, setSaveState] = useState('Not saved yet');
  const [rowVersion, setRowVersion] = useState<number | undefined>();
  const [uploading, setUploading] = useState(false);
  const hydratedId = useRef<number | 'new' | null>(null);
  const rowVersionRef = useRef<number | undefined>(undefined);

  function applyRowVersion(version: number | undefined) {
    if (version === undefined || Number.isNaN(Number(version))) return;
    const next = Number(version);
    rowVersionRef.current = next;
    setRowVersion(next);
  }

  useEffect(() => {
    if (isNew) {
      hydratedId.current = 'new';
      return;
    }
    const item = existing.data?.item;
    const draft = existing.data?.draft;
    if (!item) return;
    if (hydratedId.current === item.id) return;
    hydratedId.current = item.id;
    setTitle(draft?.title || item.title);
    setSlug(item.slug);
    setExcerpt(draft?.excerpt || '');
    setContentType(item.contentType);
    setCategoryId(item.categoryId || '');
    setBodyJson((draft?.bodyJson as Record<string, unknown>) || emptyDoc());
    setSeoTitle(draft?.seo?.title || '');
    setSeoDescription(draft?.seo?.description || '');
    setIsFeatured(item.isFeatured);
    setHomepageVisible(item.homepageVisible);
    setFeaturedImageId(item.featuredImageId);
    const payload = draft?.payload || {};
    const fromPayload = Array.isArray(payload.galleryImageIds)
      ? payload.galleryImageIds.map(Number).filter((id) => Number.isFinite(id) && id !== item.featuredImageId)
      : [];
    const fromAttachments = (existing.data?.attachments || [])
      .filter((entry) => entry.usageType === 'gallery')
      .map((entry) => entry.assetId)
      .filter((id) => id !== item.featuredImageId);
    setGalleryImageIds(fromPayload.length ? fromPayload : fromAttachments);
    setVideoUrl(String(payload.videoUrl || ''));
    const loadedVideoId = Number(payload.videoAssetId);
    setVideoAssetId(Number.isFinite(loadedVideoId) && loadedVideoId > 0 ? loadedVideoId : null);
    setDocumentNote(String(payload.documentNote || ''));
    const loadedDocumentId = Number(payload.documentAssetId);
    setDocumentAssetId(Number.isFinite(loadedDocumentId) && loadedDocumentId > 0 ? loadedDocumentId : null);
    setDocumentFileName(null);
    setScheduledAt(item.scheduledAt ? utcInputValue(new Date(item.scheduledAt)) : '');
    applyRowVersion(Number(item.rowVersion));
  }, [existing.data, isNew]);

  const payload = useMemo(
    () => ({
      title,
      slug,
      excerpt,
      contentType,
      categoryId: categoryId || null,
      bodyJson: contentType === 'gallery' ? emptyDoc() : bodyJson,
      seo: {
        title: (seoTitle.trim() || title.trim()).slice(0, 70),
        description: (seoDescription.trim() || excerpt.trim()).slice(0, 180),
      },
      payload: {
        videoUrl: contentType === 'video' ? videoUrl : '',
        videoAssetId: contentType === 'video' ? videoAssetId : null,
        documentNote: contentType === 'document' ? documentNote : '',
        documentAssetId: contentType === 'document' ? documentAssetId : null,
        galleryImageIds: contentType === 'gallery' ? galleryImageIds.slice(0, MAX_GALLERY_IMAGES - (featuredImageId ? 1 : 0)) : [],
      },
      featuredImageId: featuredImageId || null,
      isFeatured,
      homepageVisible,
      scheduledAt: scheduledAt && parseUtcInput(scheduledAt).getTime() > Date.now() ? parseUtcInput(scheduledAt).toISOString() : null,
      ...(rowVersion !== undefined ? { rowVersion } : {}),
    }),
    [
      title,
      slug,
      excerpt,
      contentType,
      categoryId,
      bodyJson,
      seoTitle,
      seoDescription,
      videoUrl,
      videoAssetId,
      documentNote,
      documentAssetId,
      galleryImageIds,
      featuredImageId,
      isFeatured,
      homepageVisible,
      scheduledAt,
      rowVersion,
    ],
  );

  async function persistDraft() {
    const withVersion = () => ({
      ...payload,
      ...(rowVersionRef.current !== undefined ? { rowVersion: rowVersionRef.current } : {}),
    });
    try {
      return await saveContent(withVersion(), numericId);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'VERSION_CONFLICT' && numericId) {
        const latest = await getContent(numericId);
        applyRowVersion(latest.item?.rowVersion);
        return saveContent(withVersion(), numericId);
      }
      throw err;
    }
  }

  const save = useMutation({
    mutationFn: persistDraft,
    onSuccess: (data) => {
      setSaveState(`Saved ${new Date().toLocaleTimeString()}`);
      toast({ tone: 'success', title: 'Draft saved' });
      applyRowVersion(data.item?.rowVersion);
      if (data.item?.id) hydratedId.current = data.item.id;
      void queryClient.invalidateQueries({ queryKey: ['cms-content'] });
      if (isNew && data.item?.id) navigate(`/content/${data.item.id}`, { replace: true });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Save failed' }),
  });

  const publish = useMutation({
    mutationFn: async () => {
      const saved = await persistDraft();
      applyRowVersion(saved.item?.rowVersion);
      const idToUse = numericId || saved.item.id;
      const published = await contentAction(idToUse, 'publish');
      applyRowVersion(published?.item?.rowVersion);
      return idToUse;
    },
    onSuccess: async (id) => {
      toast({ tone: 'success', title: existing.data?.item?.status === 'published' ? 'Published update live' : 'Published' });
      try {
        const latest = await getContent(id);
        applyRowVersion(latest.item?.rowVersion);
        if (latest.item?.id) hydratedId.current = latest.item.id;
      } catch {
        /* version already applied from the publish response */
      }
      void queryClient.invalidateQueries({ queryKey: ['cms-content'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-item', id] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Publish failed' }),
  });

  async function uploadAsset(file: File) {
    return uploadMedia(file, { altText: title || file.name });
  }

  async function handleCoverUpload(file: File) {
    setUploading(true);
    try {
      const asset = await uploadAsset(file);
      setFeaturedImageId(asset.id);
      toast({ tone: 'success', title: 'Cover image uploaded' });
    } catch (err) {
      toast({ tone: 'error', title: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setUploading(false);
    }
  }

  async function handleGalleryUpload(files: File[]) {
    const imageFiles = files.filter((file) => file.type.startsWith('image/'));
    const used = (featuredImageId ? 1 : 0) + galleryImageIds.length;
    const remaining = MAX_GALLERY_IMAGES - used;
    if (remaining <= 0) {
      toast({ tone: 'error', title: `You can add up to ${MAX_GALLERY_IMAGES} images in one gallery.` });
      return;
    }
    const batch = imageFiles.slice(0, remaining);
    if (imageFiles.length > remaining) {
      toast({ tone: 'error', title: `Only ${remaining} more image${remaining === 1 ? '' : 's'} can be added (maximum ${MAX_GALLERY_IMAGES}).` });
    }
    if (!batch.length) {
      toast({ tone: 'error', title: 'Choose JPEG, PNG, WebP or GIF files.' });
      return;
    }
    setUploading(true);
    try {
      const uploaded: number[] = [];
      const chunkSize = 4;
      for (let index = 0; index < batch.length; index += chunkSize) {
        const chunk = batch.slice(index, index + chunkSize);
        const assets = await Promise.all(chunk.map((file) => uploadAsset(file)));
        uploaded.push(...assets.map((asset) => asset.id));
      }
      if (!featuredImageId && uploaded.length) {
        setFeaturedImageId(uploaded[0]);
        setGalleryImageIds((current) => [...current, ...uploaded.slice(1)].slice(0, MAX_GALLERY_IMAGES - 1));
      } else {
        setGalleryImageIds((current) => [...current, ...uploaded].slice(0, MAX_GALLERY_IMAGES - (featuredImageId ? 1 : 0)));
      }
      toast({ tone: 'success', title: uploaded.length === 1 ? 'Image added' : `${uploaded.length} images added` });
    } catch (err) {
      toast({ tone: 'error', title: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setUploading(false);
    }
  }

  async function handleVideoFile(file: File) {
    setUploading(true);
    try {
      const asset = await uploadAsset(file);
      setVideoAssetId(asset.id);
      toast({ tone: 'success', title: 'Video uploaded' });
    } catch (err) {
      toast({ tone: 'error', title: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setUploading(false);
    }
  }

  async function handleDocumentFile(file: File) {
    setUploading(true);
    try {
      const asset = await uploadAsset(file);
      setDocumentAssetId(asset.id);
      setDocumentFileName(asset.originalFilename);
      toast({ tone: 'success', title: 'Document uploaded' });
    } catch (err) {
      toast({ tone: 'error', title: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setUploading(false);
    }
  }

  const gallerySlotsLeft = MAX_GALLERY_IMAGES - ((featuredImageId ? 1 : 0) + galleryImageIds.length);

  const typeMeta = TYPE_META.find((item) => item.value === contentType) || TYPE_META[0];
  const canSave = title.trim().length >= 3;
  const scheduleMin = futureUtcMin();
  const scheduleIsFuture = Boolean(scheduledAt && scheduledAt >= scheduleMin);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isNew ? `New ${CONTENT_TYPE_LABEL[contentType].toLowerCase()}` : title || 'Edit content'}
        description={`${saveState} · ${typeMeta.hint}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/content">Back</Link>
            </Button>
            <Button type="button" variant="outline" onClick={() => save.mutate()} disabled={save.isPending || !canSave}>
              {save.isPending ? 'Saving…' : 'Save draft'}
            </Button>
            <Button type="button" onClick={() => publish.mutate()} disabled={publish.isPending || !canSave}>
              {publish.isPending
                ? 'Publishing…'
                : existing.data?.item?.status === 'published'
                  ? 'Update published'
                  : 'Publish'}
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <section className="rounded-xl border border-border bg-surface p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">Content type</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TYPE_META.map((item) => {
                const Icon = item.icon;
                const active = contentType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setContentType(item.value)}
                    className={cn(
                      'flex items-start gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors',
                      active ? 'border-primary bg-selected text-primary' : 'border-border hover:bg-hover',
                    )}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      <span className="block text-xs font-semibold">{CONTENT_TYPE_LABEL[item.value]}</span>
                      <span className={cn('mt-0.5 block text-[11px]', active ? 'text-primary/80' : 'text-muted')}>
                        {item.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
            <div>
              <Label htmlFor="content-title">Title</Label>
              <Input
                id="content-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Clear headline for the newsroom"
                required
              />
              <FieldHint>At least 3 characters. This is what the public page uses as the heading.</FieldHint>
            </div>

            {contentType === 'gallery' ? (
              <>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="content-excerpt">Short caption</Label>
                    <span className="text-[11px] text-muted">{excerpt.length}/180</span>
                  </div>
                  <Textarea
                    id="content-excerpt"
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value.slice(0, 180))}
                    rows={2}
                    placeholder="Optional one-line caption under the photos"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Label>Photos</Label>
                    <span className="text-[11px] text-muted">
                      {(featuredImageId ? 1 : 0) + galleryImageIds.length}/{MAX_GALLERY_IMAGES} · {gallerySlotsLeft} remaining
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Select up to {MAX_GALLERY_IMAGES} images at once. The first image is the cover.
                  </p>
                  <div className="mt-3">
                    <MediaDropzone
                      uploading={uploading}
                      multiple
                      title="Add gallery photos"
                      browseLabel="Select photos"
                      hint="JPEG, PNG, WebP or GIF. Hold Ctrl or Cmd to pick several files."
                      onFiles={(files) => void handleGalleryUpload(files)}
                    />
                  </div>
                  {(featuredImageId || galleryImageIds.length > 0) && (
                    <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {featuredImageId ? (
                        <li className="relative overflow-hidden rounded-md border border-primary">
                          <img
                            src={`${getApiBaseUrl()}/cms-assets/${featuredImageId}`}
                            alt=""
                            className="aspect-square w-full object-cover"
                          />
                          <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-fg">
                            Cover
                          </span>
                          <button
                            type="button"
                            className="absolute right-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                            onClick={() => {
                              const next = galleryImageIds[0];
                              setFeaturedImageId(next ?? null);
                              if (next) setGalleryImageIds((current) => current.slice(1));
                            }}
                          >
                            Remove
                          </button>
                        </li>
                      ) : null}
                      {galleryImageIds.map((id) => (
                        <li key={id} className="relative overflow-hidden rounded-md border border-border">
                          <img src={`${getApiBaseUrl()}/cms-assets/${id}`} alt="" className="aspect-square w-full object-cover" />
                          <div className="absolute inset-x-1 bottom-1 flex gap-1">
                            <button
                              type="button"
                              className="flex-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                              onClick={() => {
                                if (featuredImageId) {
                                  setGalleryImageIds((current) => [featuredImageId, ...current.filter((item) => item !== id)]);
                                } else {
                                  setGalleryImageIds((current) => current.filter((item) => item !== id));
                                }
                                setFeaturedImageId(id);
                              }}
                            >
                              Cover
                            </button>
                            <button
                              type="button"
                              className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                              onClick={() => setGalleryImageIds((current) => current.filter((item) => item !== id))}
                            >
                              Remove
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : (
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="content-excerpt">Excerpt</Label>
                  <span className="text-[11px] text-muted">{excerpt.length}/500</span>
                </div>
                <Textarea
                  id="content-excerpt"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value.slice(0, 500))}
                  rows={contentType === 'video' || contentType === 'document' ? 2 : 3}
                  placeholder="One or two sentences shown on listing cards"
                />
              </div>
            )}

            {contentType === 'video' && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="video-url">YouTube or Vimeo URL</Label>
                  <Input
                    id="video-url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=…"
                  />
                  <FieldHint>Paste a YouTube or Vimeo link, or upload an MP4/WebM file. You can use either.</FieldHint>
                </div>
                <MediaDropzone
                  previewUrl={videoAssetId ? `${getApiBaseUrl()}/cms-assets/${videoAssetId}` : null}
                  previewKind="video"
                  uploading={uploading}
                  accept="video/mp4,video/webm"
                  title="Upload a video file"
                  browseLabel="Upload video"
                  hint="MP4 or WebM, up to 80MB. Optional if you already added a YouTube or Vimeo link."
                  onFile={(file) => void handleVideoFile(file)}
                  onClear={() => setVideoAssetId(null)}
                />
              </div>
            )}

            {contentType === 'document' && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="doc-notes">Document note</Label>
                  <Input
                    id="doc-notes"
                    value={documentNote}
                    onChange={(e) => setDocumentNote(e.target.value)}
                    placeholder="Optional note shown with the download"
                  />
                </div>
                <MediaDropzone
                  previewUrl={null}
                  previewKind="file"
                  fileName={documentAssetId ? documentFileName || 'Document attached' : null}
                  uploading={uploading}
                  accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  title="Upload the document"
                  browseLabel="Upload file"
                  hint="PDF or DOCX. Visitors can download it from the public page."
                  onFile={(file) => void handleDocumentFile(file)}
                  onClear={() => {
                    setDocumentAssetId(null);
                    setDocumentFileName(null);
                  }}
                />
              </div>
            )}

            {contentType !== 'gallery' && (
              <div>
                <Label>{contentType === 'video' ? 'Text with the video' : 'Body'}</Label>
                <div className="mt-1.5">
                  <RichTextEditor value={bodyJson} onChange={setBodyJson} />
                </div>
                <FieldHint>
                  {contentType === 'video'
                    ? 'Add a short introduction or caption under the player.'
                    : contentType === 'document'
                      ? 'Optional context shown with the download.'
                      : 'Use headings, lists and links. Drafts stay private until you publish.'}
                </FieldHint>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          {contentType !== 'gallery' ? (
            <section className="rounded-xl border border-border bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">Cover</p>
              <p className="mt-1 text-xs text-muted">Shown on cards and at the top of the story.</p>
              <div className="mt-3">
                <MediaDropzone
                  previewUrl={featuredImageId ? `${getApiBaseUrl()}/cms-assets/${featuredImageId}` : null}
                  uploading={uploading}
                  title={contentType === 'video' ? 'Add a thumbnail' : 'Add a cover image'}
                  hint="JPEG, PNG, WebP or GIF."
                  onFile={(file) => void handleCoverUpload(file)}
                  onClear={() => setFeaturedImageId(null)}
                />
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-border bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">Cover</p>
              <p className="mt-1 text-xs text-muted">
                The first photo in the set is the cover. Add images in the Photos lane on the left.
              </p>
              {featuredImageId ? (
                <img
                  src={`${getApiBaseUrl()}/cms-assets/${featuredImageId}`}
                  alt=""
                  className="mt-3 aspect-video w-full rounded-lg border border-border object-cover"
                />
              ) : null}
            </section>
          )}

          <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">Organisation</p>
            <div>
              <Label htmlFor="content-slug">URL slug</Label>
              <Input id="content-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="generated-from-title" />
              <FieldHint>Leave empty to generate from the title.</FieldHint>
            </div>
            <div>
              <Label htmlFor="content-category">Category</Label>
              <Select
                id="content-category"
                value={String(categoryId)}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">Uncategorised</option>
                {(categories.data?.items || []).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">Publish</p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
              <span>
                Featured
                <span className="mt-0.5 block text-[11px] text-muted">Pin at the top of Media</span>
              </span>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
              <span>
                Homepage
                <span className="mt-0.5 block text-[11px] text-muted">Show in Latest news</span>
              </span>
              <Switch checked={homepageVisible} onCheckedChange={setHomepageVisible} />
            </div>
            <div>
              <Label htmlFor="content-schedule">Schedule (UTC)</Label>
              <Input
                id="content-schedule"
                type="datetime-local"
                min={scheduleMin}
                value={scheduledAt}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!next) {
                    setScheduledAt('');
                    return;
                  }
                  if (next < futureUtcMin()) {
                    setScheduledAt(futureUtcMin());
                    toast({ tone: 'error', title: 'Choose a future date and time (UTC)' });
                    return;
                  }
                  setScheduledAt(next);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 w-full"
                disabled={!numericId || !scheduleIsFuture}
                onClick={() => {
                  if (!scheduleIsFuture) {
                    toast({ tone: 'error', title: 'Choose a future date and time (UTC)' });
                    return;
                  }
                  contentAction(numericId!, 'schedule', { scheduledAt: parseUtcInput(scheduledAt).toISOString() })
                    .then(() => toast({ tone: 'success', title: 'Scheduled' }))
                    .catch((err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Schedule failed' }));
                }}
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Schedule publication
              </Button>
              <FieldHint>Past times are blocked. Save a draft first, then schedule. It stays private until that UTC time.</FieldHint>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">SEO</p>
            <p className="text-xs text-muted">Required for every article, video and media page. Search engines and social cards use this.</p>
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="seo-title">SEO title</Label>
                <span className="text-[11px] text-muted">{seoTitle.length}/70</span>
              </div>
              <Input
                id="seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value.slice(0, 70))}
                placeholder={title || 'Uses the headline if left empty'}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="seo-desc">Meta description</Label>
                <span className="text-[11px] text-muted">{seoDescription.length}/180</span>
              </div>
              <Textarea
                id="seo-desc"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value.slice(0, 180))}
                rows={3}
                placeholder={excerpt || 'Uses the excerpt if left empty'}
              />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
