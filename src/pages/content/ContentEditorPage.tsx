import { useEffect, useMemo, useState } from 'react';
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
import { getApiBaseUrl } from '@/services/api/client';
import { cn } from '@/lib/utils';

const TYPE_META: Array<{ value: ContentType; icon: typeof Newspaper; hint: string }> = [
  { value: 'article', icon: Newspaper, hint: 'Long-form newsroom story' },
  { value: 'announcement', icon: ScrollText, hint: 'Short official update' },
  { value: 'press_release', icon: FileText, hint: 'Media statement' },
  { value: 'gallery', icon: Image, hint: 'Photo set with a cover' },
  { value: 'video', icon: Video, hint: 'YouTube or Vimeo embed' },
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
  const [videoUrl, setVideoUrl] = useState('');
  const [documentNote, setDocumentNote] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [saveState, setSaveState] = useState('Not saved yet');
  const [rowVersion, setRowVersion] = useState<number | undefined>();
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const item = existing.data?.item;
    const draft = existing.data?.draft;
    if (!item) return;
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
    setVideoUrl(String(draft?.payload?.videoUrl || ''));
    setDocumentNote(String(draft?.payload?.documentNote || ''));
    setScheduledAt(item.scheduledAt ? utcInputValue(new Date(item.scheduledAt)) : '');
    setRowVersion(item.rowVersion);
  }, [existing.data]);

  const payload = useMemo(
    () => ({
      title,
      slug,
      excerpt,
      contentType,
      categoryId: categoryId || null,
      bodyJson,
      seo: { title: seoTitle.trim() || title.trim(), description: seoDescription.trim() || excerpt.trim() },
      payload:
        contentType === 'video' ? { videoUrl } : contentType === 'document' ? { documentNote } : {},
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
      documentNote,
      featuredImageId,
      isFeatured,
      homepageVisible,
      scheduledAt,
      rowVersion,
    ],
  );

  const save = useMutation({
    mutationFn: () => saveContent(payload, numericId),
    onSuccess: (data) => {
      setSaveState(`Saved ${new Date().toLocaleTimeString()}`);
      toast({ tone: 'success', title: 'Draft saved' });
      void queryClient.invalidateQueries({ queryKey: ['cms-content'] });
      if (isNew && data.item?.id) navigate(`/content/${data.item.id}`, { replace: true });
      else void queryClient.invalidateQueries({ queryKey: ['cms-item', numericId] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Save failed' }),
  });

  const publish = useMutation({
    mutationFn: async () => {
      const saved = await saveContent(payload, numericId);
      const idToUse = numericId || saved.item.id;
      await contentAction(idToUse, 'publish');
      return idToUse;
    },
    onSuccess: () => {
      toast({ tone: 'success', title: 'Published' });
      void queryClient.invalidateQueries({ queryKey: ['cms-content'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-item'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Publish failed' }),
  });

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const asset = await uploadMedia(file, { altText: title || file.name });
      setFeaturedImageId(asset.id);
      toast({ tone: 'success', title: 'Image uploaded' });
    } catch (err) {
      toast({ tone: 'error', title: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setUploading(false);
    }
  }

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
              {publish.isPending ? 'Publishing…' : 'Publish'}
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
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="content-excerpt">Excerpt</Label>
                <span className="text-[11px] text-muted">{excerpt.length}/500</span>
              </div>
              <Textarea
                id="content-excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value.slice(0, 500))}
                rows={3}
                placeholder="One or two sentences shown on listing cards"
              />
            </div>
            {contentType === 'video' && (
              <div>
                <Label htmlFor="video-url">YouTube or Vimeo URL</Label>
                <Input
                  id="video-url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=…"
                />
                <FieldHint>Only YouTube and Vimeo links are accepted. The player appears on the public page.</FieldHint>
              </div>
            )}
            {contentType === 'document' && (
              <div>
                <Label htmlFor="doc-notes">Document note</Label>
                <Input
                  id="doc-notes"
                  value={documentNote}
                  onChange={(e) => setDocumentNote(e.target.value)}
                  placeholder="Optional note shown with the download"
                />
              </div>
            )}
            <div>
              <Label>Body</Label>
              <div className="mt-1.5">
                <RichTextEditor value={bodyJson} onChange={setBodyJson} />
              </div>
              <FieldHint>Use headings, lists and links. Drafts stay private until you publish.</FieldHint>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-secondary">Cover</p>
            <p className="mt-1 text-xs text-muted">Shown on cards and at the top of the story.</p>
            <div className="mt-3">
              <MediaDropzone
                previewUrl={featuredImageId ? `${getApiBaseUrl()}/cms-assets/${featuredImageId}` : null}
                uploading={uploading}
                title="Add a cover image"
                hint="Drop a file here, or browse. JPEG, PNG, WebP or GIF."
                onFile={(file) => void handleUpload(file)}
                onClear={() => setFeaturedImageId(null)}
              />
            </div>
          </section>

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
