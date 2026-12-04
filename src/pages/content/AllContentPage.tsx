import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Newspaper, Plus } from 'lucide-react';
import { contentAction, defaultType, listContent, trashContent } from '@/features/content/api';
import { CONTENT_TYPE_LABEL, STATUS_TONE, type ContentStatus, type ContentType } from '@/features/content/types';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { formatDateTime, formatStatus } from '@/lib/format';
import { toast } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';

const TITLES: Record<string, string> = {
  '/content/articles': 'Blog articles',
  '/content/announcements': 'Announcements',
  '/content/press': 'Press releases',
  '/content/galleries': 'Photo galleries',
  '/content/videos': 'Videos',
  '/content/documents': 'Documents',
  '/content/scheduled': 'Scheduled content',
  '/content/drafts': 'Drafts',
  '/content/trash': 'Trash',
};

export function AllContentPage() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const canCreate = useAuthStore((s) => s.hasPermission('content.create'));
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const type = defaultType(location.pathname);
  const trashOnly = location.pathname === '/content/trash';
  const forcedStatus =
    location.pathname === '/content/scheduled' ? 'scheduled' : location.pathname === '/content/drafts' ? 'draft' : status;

  const query = useQuery({
    queryKey: ['cms-content', location.pathname, search, forcedStatus, page, type],
    queryFn: () =>
      listContent({
        search,
        status: trashOnly ? undefined : forcedStatus,
        type,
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

  const title = TITLES[location.pathname] || 'All content';
  const items = query.data?.items ?? [];
  const newType = useMemo(() => type || 'article', [type]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description="Only published items appear on the public website. Drafts stay private."
        actions={
          canCreate && !trashOnly ? (
            <Button asChild>
              <Link to={`/content/new?type=${newType}`}>
                <Plus className="h-4 w-4" />
                New
              </Link>
            </Button>
          ) : null
        }
      />
      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Search title"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
        {!forcedStatus && !trashOnly && (
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {['draft', 'pending_review', 'published', 'scheduled', 'unpublished', 'archived'].map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </Select>
        )}
      </div>
      {query.isError && <ErrorState description="Unable to load content." onRetry={() => void query.refetch()} />}
      {!query.isLoading && items.length === 0 && (
        <EmptyState icon={Newspaper} title="No matching content" description="Create a draft, then publish it when it is approved for release." />
      )}
      {items.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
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
