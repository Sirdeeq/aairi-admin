import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import { ApiClientError, apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { formatDateTime, formatStatus } from '@/lib/format';
import { downloadCsv, useAdminTable } from '@/hooks/useAdminTable';
import { toast } from '@/stores/toastStore';

interface NotificationState {
  event_type: string;
  status: string;
  error_message?: string | null;
  created_at: string;
}

interface Enquiry {
  id: number;
  enquiry_code: string;
  full_name: string;
  organisation: string | null;
  email: string;
  category: string;
  message: string;
  status?: string;
  created_at: string;
  notification?: NotificationState | null;
}

interface Reply {
  id: number;
  to_email: string;
  subject: string;
  body: string;
  delivery: string;
  created_at: string;
  actor_name: string | null;
}

function mailtoHref(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const ENQUIRY_CATEGORIES = [
  'General enquiry',
  'Investor enquiry',
  'Strategic partnership',
  'Sponsorship',
  'Media enquiry',
  'Agribusiness application',
  'Bootcamp enquiry',
  'Awards and recognition',
];

const ENQUIRY_STATUSES = ['new', 'read', 'in_progress', 'replied', 'resolved'];

export function EnquiriesPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const table = useAdminTable<Enquiry>({
    queryKey: 'operations-enquiries',
    path: '/admin/enquiries',
    filters: { category, status, from, to },
  });

  const detail = useQuery({
    queryKey: ['operations-enquiry', openId],
    queryFn: () =>
      apiRequest<{ item: Enquiry; replies: Reply[]; notifications?: NotificationState[]; mailConfigured: boolean }>(
        `/admin/enquiries/${openId}`,
      ),
    enabled: Boolean(openId),
  });

  const item = detail.data?.item;
  const replies = detail.data?.replies ?? [];
  const notifications = detail.data?.notifications ?? [];
  const mailConfigured = detail.data?.mailConfigured ?? false;
  const defaultSubject = useMemo(() => (item ? `Response to Your Enquiry (${item.enquiry_code})` : ''), [item]);
  const quotedBody = useMemo(() => {
    if (!item) return '';
    return ['', '—', `Original enquiry (${item.enquiry_code})`, `${item.full_name} <${item.email}>`, item.category, '', item.message].join('\n');
  }, [item]);

  function openEnquiry(row: Enquiry) {
    setOpenId(row.id);
    setSubject(`Response to Your Enquiry (${row.enquiry_code})`);
    setBody(`Dear ${row.full_name},\n\nThank you for contacting AAIRI.\n\n\nKind regards,\nAAIRI Secretariat`);
  }

  const bulk = useMutation({
    mutationFn: (next: string) => apiRequest('/admin/enquiries/bulk-status', { method: 'PATCH', body: { ids: table.selected, status: next } }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Selected enquiries updated' });
      table.setSelected([]);
      void table.query.refetch();
    },
  });

  const statusMutation = useMutation({
    mutationFn: (next: string) => apiRequest(`/admin/enquiries/${openId}/status`, { method: 'PATCH', body: { status: next } }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Enquiry status updated' });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiry', openId] });
      void table.query.refetch();
    },
  });

  const retryNotification = useMutation({
    mutationFn: () =>
      apiRequest<{ sent?: boolean; reason?: string }>('/admin/notifications/retry', {
        method: 'POST',
        body: { eventType: `enquiry:${item!.enquiry_code}`, reference: item!.enquiry_code },
      }),
    onSuccess: (data) => {
      toast({
        tone: data.sent ? 'success' : 'info',
        title: data.sent ? 'Notification resent' : 'Notification not sent',
        description: data.reason,
      });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiry', openId] });
    },
  });

  const reply = useMutation({
    mutationFn: (via?: 'mailto') =>
      apiRequest<{ delivery: string; to: string }>(`/admin/enquiries/${openId}/reply`, {
        method: 'POST',
        body: { subject: subject.trim() || defaultSubject, body: `${body.trim()}\n${quotedBody}`, via },
      }),
    onSuccess: (data) => {
      toast({
        tone: 'success',
        title: data.delivery === 'sent' ? 'Reply emailed' : 'Opened in your email app',
        description: data.delivery === 'sent' ? `Sent to ${data.to}` : `Your email application should open addressed to ${data.to}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiry', openId] });
    },
  });

  function openMailApp() {
    if (!item) return;
    window.location.href = mailtoHref(item.email, subject.trim() || defaultSubject, `${body.trim()}\n${quotedBody}`);
    reply.mutate('mailto');
  }

  async function sendReply() {
    if (!item) return;
    try {
      await reply.mutateAsync();
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'MAIL_NOT_CONFIGURED' || err.status === 503)) {
        window.location.href = mailtoHref(item.email, subject.trim() || defaultSubject, `${body.trim()}\n${quotedBody}`);
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Enquiries" description="AAIRI and ACL public form submissions. Search, filter and export the live database." />
      <DataTable
        columns={[
          { id: 'enquiry_code', header: 'Reference', sortable: true, cell: (row) => <span className="font-medium">{row.enquiry_code}</span> },
          {
            id: 'full_name',
            header: 'From',
            sortable: true,
            cell: (row) => (
              <div>
                {row.full_name}
                <p className="text-xs text-fg-secondary">{row.email}</p>
              </div>
            ),
          },
          { id: 'category', header: 'Type', sortable: true, cell: (row) => row.category },
          { id: 'message', header: 'Message', className: 'max-w-xs truncate', cell: (row) => row.message },
          {
            id: 'status',
            header: 'Status',
            sortable: true,
            cell: (row) => <Badge>{formatStatus(row.status || 'new')}</Badge>,
          },
          {
            id: 'created_at',
            header: 'Received',
            sortable: true,
            cell: (row) => formatDateTime(row.created_at),
          },
        ]}
        rows={table.items}
        rowId={(row) => row.id}
        total={table.total}
        page={table.page}
        pageSize={table.pageSize}
        totalPages={table.totalPages}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sortBy={table.sortBy}
        sortOrder={table.sortOrder}
        onSort={table.toggleSort}
        search={table.searchInput}
        onSearch={table.setSearchInput}
        onClearSearch={table.clearSearch}
        searchPlaceholder="Search name, email, organisation or reference"
        selected={table.selected}
        onToggle={table.toggle}
        onTogglePage={table.togglePage}
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={ScrollText}
        emptyTitle="No enquiries match"
        emptyDescription="Try another search or clear the filters."
        filters={
          <>
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-52">
              <option value="">All types</option>
              {ENQUIRY_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
              <option value="">All statuses</option>
              {ENQUIRY_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {formatStatus(value)}
                </option>
              ))}
            </Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
          </>
        }
        toolbar={
          <Button
            type="button"
            variant="outline"
            onClick={() => downloadCsv(`/admin/enquiries/export?${table.params}`, 'aairi-enquiries.csv').catch((err) => toast({ tone: 'error', title: String(err.message) }))}
          >
            Export CSV
          </Button>
        }
        bulkBar={
          <>
            <Button type="button" size="sm" variant="outline" onClick={() => bulk.mutate('read')}>
              Mark read
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => bulk.mutate('new')}>
              Mark unread
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => bulk.mutate('resolved')}>
              Mark resolved
            </Button>
          </>
        }
        actions={[
          { label: 'View', onSelect: openEnquiry },
          { label: 'Reply in email app', onSelect: openEnquiry },
        ]}
      />

      <Dialog open={Boolean(openId)} onOpenChange={(next) => !next && setOpenId(null)}>
        <DialogContent title={item ? item.enquiry_code : 'Enquiry'} className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {!item && <p className="text-sm text-fg-secondary">Loading…</p>}
          {item && (
            <div className="space-y-5">
              <dl className="grid gap-3 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">From</dt>
                  <dd className="mt-1 font-medium">{item.full_name}</dd>
                  <dd>
                    <a className="text-primary hover:underline" href={`mailto:${item.email}`}>
                      {item.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">Organisation</dt>
                  <dd className="mt-1">{item.organisation || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">Category</dt>
                  <dd className="mt-1">{item.category}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">Received</dt>
                  <dd className="mt-1">{formatDateTime(item.created_at)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">Status</dt>
                  <dd className="mt-1">
                    <Select value={item.status || 'new'} onChange={(e) => statusMutation.mutate(e.target.value)}>
                      {ENQUIRY_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {formatStatus(value)}
                        </option>
                      ))}
                    </Select>
                  </dd>
                </div>
              </dl>
              <p className="whitespace-pre-wrap rounded-md border border-border bg-hover/40 p-3 text-sm">{item.message}</p>
              {notifications.map((entry) => (
                <p key={`${entry.event_type}-${entry.created_at}`} className="text-sm text-fg-secondary">
                  Notification {formatStatus(entry.status)}
                  {entry.error_message ? ` · ${entry.error_message}` : ''}
                </p>
              ))}
              {notifications.some((entry) => entry.status !== 'sent') && (
                <Button type="button" size="sm" variant="outline" onClick={() => retryNotification.mutate()}>
                  Retry staff email
                </Button>
              )}
              {replies.map((entry) => (
                <div key={entry.id} className="rounded-md border border-border p-3 text-sm">
                  <p className="text-xs text-fg-secondary">
                    {formatDateTime(entry.created_at)} · {formatStatus(entry.delivery)}
                  </p>
                  <p className="mt-1 font-medium">{entry.subject}</p>
                  <p className="mt-1 whitespace-pre-wrap">{entry.body}</p>
                </div>
              ))}
              <div className="space-y-3 border-t border-border pt-4">
                <Label htmlFor="reply-subject">Subject</Label>
                <Input id="reply-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                <Label htmlFor="reply-body">Message</Label>
                <Textarea id="reply-body" rows={8} value={body} onChange={(e) => setBody(e.target.value)} />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={openMailApp} disabled={body.trim().length < 2}>
                    Reply in email app
                  </Button>
                  {mailConfigured ? (
                    <Button type="button" variant="outline" onClick={() => void sendReply()}>
                      Send from AAIRI (SMTP)
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
