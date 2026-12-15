import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Newspaper, Plus } from 'lucide-react';
import { contentAction, getOverview, listContent, trashContent } from '@/features/content/api';
import { apiRequest } from '@/services/api/client';
import { CONTENT_TYPE_LABEL, STATUS_TONE, type ContentStatus, type ContentType } from '@/features/content/types';
import { PageHeader } from '@/components/shared/page-header';
import { Kpi, KpiGrid } from '@/components/shared/kpi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime, formatStatus } from '@/lib/format';
import { toast } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import { MediaLibraryPage } from './MediaLibraryPage';
import { CategoriesPage } from './CategoriesPage';

const TYPES: Array<{ value: '' | ContentType; label: string }> = [
  { value: '', label: 'All types' },
  { value: 'article', label: 'Articles' },
  { value: 'announcement', label: 'Announcements' },
  { value: 'press_release', label: 'Press releases' },
  { value: 'gallery', label: 'Galleries' },
  { value: 'video', label: 'Videos' },
  { value: 'document', label: 'Documents' },
];

const STATUSES: Array<{ value: string; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Drafts' },
  { value: 'pending_review', label: 'Pending review' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'published', label: 'Published' },
  { value: 'unpublished', label: 'Unpublished' },
  { value: 'archived', label: 'Archived' },
  { value: 'trash', label: 'Trash' },
];

type Workspace = 'items' | 'library' | 'categories';

export function ContentOverviewPage() {
  const [params, setParams] = useSearchParams();
  const workspace = (params.get('tab') as Workspace) || 'items';
  const type = (params.get('type') || '') as '' | ContentType;
  const status = params.get('status') || '';
  const canCreate = useAuthStore((s) => s.hasPermission('content.create'));

  function setWorkspace(tab: Workspace) {
    const next = new URLSearchParams(params);
    if (tab === 'items') next.delete('tab');
    else next.set('tab', tab);
    setParams(next, { replace: true });
  }

  function setFilter(key: 'type' | 'status', value: string) {
    const next = new URLSearchParams(params);
    next.delete('tab');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content"
        description="Articles, videos and other media live here. Change type on the editor — it is not a separate workspace."
        actions={
          canCreate && workspace === 'items' ? (
            <Button asChild>
              <Link to={`/content/new${type ? `?type=${type}` : ''}`}>
                <Plus className="h-4 w-4" />
                New content
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'items', label: 'All content' },
            { id: 'library', label: 'Media files' },
            { id: 'categories', label: 'Categories' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setWorkspace(item.id)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm',
              workspace === item.id ? 'border-primary bg-selected text-primary' : 'border-border text-fg-secondary hover:bg-hover',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {workspace === 'items' && <ContentItems type={type} status={status} onFilter={setFilter} />}
      {workspace === 'library' && <MediaLibraryPage embedded />}
      {workspace === 'categories' && <CategoriesPage embedded />}
    </div>
  );
}

function ContentItems({
  type,
  status,
  onFilter,
}: {
  type: '' | ContentType;
  status: string;
  onFilter: (key: 'type' | 'status', value: string) => void;
}) {
  const queryClient = useQueryClient();
  const canAnalytics = useAuthStore((state) => state.hasPermission('analytics.read'));
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const trashOnly = status === 'trash';
  const overview = useQuery({ queryKey: ['cms-overview'], queryFn: getOverview });

  const query = useQuery({
    queryKey: ['cms-content', search, status, page, type],
    queryFn: () =>
      listContent({
        search,
        status: trashOnly ? undefined : status || undefined,
        type: type || undefined,
        page,
        pageSize: 20,
        trash: trashOnly ? 1 : undefined,
      }),
  });

  const mutate = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      action === 'trash' ? trashContent(id) : contentAction(id, action),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Content updated' });
      void queryClient.invalidateQueries({ queryKey: ['cms-content'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-overview'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Action failed' }),
  });

  const engagement = useQuery({
    queryKey: ['analytics-content-aairi'],
    enabled: canAnalytics,
    queryFn: () =>
      apiRequest<{ items: Array<{ id: number; views: number; likes: number; downloads: number }> }>(
        '/admin/analytics/content?property=aairi&range=12m',
      ),
  });
  const statsById = useMemo(() => {
    const map = new Map<number, { views: number; likes: number; downloads: number }>();
    (engagement.data?.items || []).forEach((item) => map.set(item.id, item));
    return map;
  }, [engagement.data]);
  const items = query.data?.items ?? [];
  const totals = overview.data?.totals;
  const newType = useMemo(() => type || 'article', [type]);

  return (
    <div className="space-y-6">
      {overview.isLoading && <Skeleton className="h-24" />}
      {totals && (
        <KpiGrid>
          <Kpi label="Total" value={totals.total} />
          <Kpi label="Published" value={totals.published} />
          <Kpi label="Drafts" value={totals.drafts} />
          <Kpi label="Scheduled" value={totals.scheduled} />
        </KpiGrid>
      )}

      <div className="flex flex-wrap gap-1.5">
        {TYPES.map((item) => (
          <button
            key={item.value || 'all-types'}
            type="button"
            onClick={() => {
              onFilter('type', item.value);
              setPage(1);
            }}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium',
              type === item.value ? 'bg-selected text-primary' : 'text-fg-secondary hover:bg-hover',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((item) => (
          <button
            key={item.value || 'all-status'}
            type="button"
            onClick={() => {
              onFilter('status', item.value);
              setPage(1);
            }}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium',
              status === item.value ? 'bg-selected text-primary' : 'text-fg-secondary hover:bg-hover',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Input
        placeholder="Search title"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        className="max-w-xs"
      />

      {query.isError && <ErrorState description="Unable to load content." onRetry={() => void query.refetch()} />}
      {!query.isLoading && items.length === 0 && (
        <EmptyState
          icon={Newspaper}
          title="No matching content"
          description="Create a draft, then publish it when it is approved for release."
          action={
            <Button asChild>
              <Link to={`/content/new?type=${newType}`}>
                <Plus className="h-4 w-4" />
                New content
              </Link>
            </Button>
          }
        />
      )}
      {items.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Likes</TableHead>
              <TableHead>Downloads</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Link to={`/content/${item.id}`} className="font-medium hover:underline">
                    {item.title}
                  </Link>
                  <p className="text-xs text-fg-secondary">{item.categoryName || 'Uncategorised'}</p>
                </TableCell>
                <TableCell>{CONTENT_TYPE_LABEL[item.contentType as ContentType]}</TableCell>
                <TableCell>
                  <Badge tone={STATUS_TONE[item.status as ContentStatus]}>{formatStatus(item.status)}</Badge>
                </TableCell>
                <TableCell>{statsById.get(item.id)?.views ?? 0}</TableCell>
                <TableCell>{statsById.get(item.id)?.likes ?? 0}</TableCell>
                <TableCell>{statsById.get(item.id)?.downloads ?? 0}</TableCell>
                <TableCell className="text-fg-secondary">{formatDateTime(item.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Actions">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={`/content/${item.id}`}>Edit</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => mutate.mutate({ id: item.id, action: 'duplicate' })}>
                        Duplicate as draft
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => mutate.mutate({ id: item.id, action: 'publish' })}>
                        Publish
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => mutate.mutate({ id: item.id, action: 'unpublish' })}>
                        Unpublish
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => mutate.mutate({ id: item.id, action: 'archive' })}>
                        Archive
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {trashOnly ? (
                        <DropdownMenuItem onSelect={() => mutate.mutate({ id: item.id, action: 'restore' })}>
                          Restore
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onSelect={() => mutate.mutate({ id: item.id, action: 'trash' })}>
                          Move to trash
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {(query.data?.total || 0) > (query.data?.pageSize || 20) && (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page * (query.data?.pageSize || 20) >= (query.data?.total || 0)}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
