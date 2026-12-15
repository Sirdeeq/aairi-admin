import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Mail, ScrollText } from 'lucide-react';
import { ApiClientError, apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatDateTime, formatStatus } from '@/lib/format';
import { toast } from '@/stores/toastStore';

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
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const query = useQuery({
    queryKey: ['operations-enquiries', search, category, status, from, to],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category) params.set('category', category);
      if (status) params.set('status', status);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      params.set('pageSize', '50');
      return apiRequest<{ items: Enquiry[]; mailConfigured?: boolean }>(`/admin/enquiries?${params.toString()}`);
    },
  });
  const items = query.data?.items ?? [];

  const detail = useQuery({
    queryKey: ['operations-enquiry', openId],
    queryFn: () =>
      apiRequest<{ item: Enquiry; replies: Reply[]; mailConfigured: boolean }>(`/admin/enquiries/${openId}`),
    enabled: Boolean(openId),
  });

  const item = detail.data?.item;
  const replies = detail.data?.replies ?? [];
  const mailConfigured = detail.data?.mailConfigured ?? query.data?.mailConfigured ?? false;

  const defaultSubject = useMemo(
    () => (item ? `Response to Your Enquiry (${item.enquiry_code})` : ''),
    [item],
  );
  const quotedBody = useMemo(() => {
    if (!item) return '';
    return [

      '',
      '—',
      `Original enquiry (${item.enquiry_code})`,
      `${item.full_name} <${item.email}>`,
      item.category,
      '',
      item.message,
    ].join('\n');
  }, [item]);

  function openEnquiry(row: Enquiry) {
    setOpenId(row.id);
    setSubject(`Response to Your Enquiry (${row.enquiry_code})`);
    setBody(`Dear ${row.full_name},\n\nThank you for contacting AAIRI.\n\n\nKind regards,\nAAIRI Secretariat`);
  }

  const statusMutation = useMutation({
    mutationFn: (next: string) =>
      apiRequest(`/admin/enquiries/${openId}/status`, { method: 'PATCH', body: { status: next } }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Enquiry status updated' });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiry', openId] });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiries'] });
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
        description:
          data.delivery === 'sent'
            ? `Sent to ${data.to}`
            : `Your email application should open addressed to ${data.to}. The dashboard has not sent this message.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiry', openId] });
      void queryClient.invalidateQueries({ queryKey: ['operations-enquiries'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Could not send reply' }),
  });

  function openMailApp() {
    if (!item) return;
    const href = mailtoHref(item.email, subject.trim() || defaultSubject, `${body.trim()}\n${quotedBody}`);
    window.location.href = href;
    reply.mutate('mailto');
  }

  async function sendReply() {
    if (!item) return;
    try {
      await reply.mutateAsync();
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'MAIL_NOT_CONFIGURED' || err.status === 503)) {
        window.location.href = mailtoHref(item.email, subject.trim() || defaultSubject, `${body.trim()}\n${quotedBody}`);
        return;
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Enquiries" description="Contact forms submitted on the AAIRI and ACL websites. Open an item to read the full submission and reply from your email application." />
      <div className="flex flex-wrap gap-2">
        <Input placeholder="Search name, email or reference" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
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
      </div>
      {items.length === 0 ? (
        <EmptyState icon={ScrollText} title="No enquiries yet" description="Public contact submissions appear here." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>From</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Received</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.enquiry_code}</TableCell>
                <TableCell>
                  {row.full_name}
                  <p className="text-xs text-fg-secondary">{row.email}</p>
                </TableCell>
                <TableCell>{row.category}</TableCell>
                <TableCell className="max-w-md truncate text-sm">{row.message}</TableCell>
                <TableCell>
                  {row.status ? (
                    <Badge tone={row.status === 'resolved' || row.status === 'replied' ? 'success' : row.status === 'read' || row.status === 'in_progress' ? 'info' : 'neutral'}>
                      {formatStatus(row.status)}
                    </Badge>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className="text-fg-secondary">{formatDateTime(row.created_at)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => openEnquiry(row)}>
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                    <Button type="button" size="sm" onClick={() => openEnquiry(row)}>
                      <Mail className="h-3.5 w-3.5" />
                      Reply
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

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
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">Reference</dt>
                  <dd className="mt-1">{item.enquiry_code}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-fg-secondary">Status</dt>
                  <dd className="mt-1">
                    <Select
                      value={item.status || 'new'}
                      onChange={(e) => statusMutation.mutate(e.target.value)}
                      className="w-full"
                    >
                      {ENQUIRY_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {formatStatus(value)}
                        </option>
                      ))}
                    </Select>
                  </dd>
                </div>
              </dl>
              <div>
                <p className="text-xs uppercase tracking-wide text-fg-secondary">Message</p>
                <p className="mt-2 whitespace-pre-wrap rounded-md border border-border bg-hover/40 p-3 text-sm">{item.message}</p>
              </div>

              {replies.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-wide text-fg-secondary">Previous replies</p>
                  {replies.map((entry) => (
                    <div key={entry.id} className="rounded-md border border-border p-3 text-sm">
                      <p className="text-xs text-fg-secondary">
                        {formatDateTime(entry.created_at)} · {entry.actor_name || 'Staff'} · {formatStatus(entry.delivery)}
                      </p>
                      <p className="mt-1 font-medium">{entry.subject}</p>
                      <p className="mt-1 whitespace-pre-wrap text-fg-secondary">{entry.body}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-sm font-semibold">Reply to {item.email}</p>
                <div>
                  <Label htmlFor="reply-subject">Subject</Label>
                  <Input id="reply-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="reply-body">Message</Label>
                  <Textarea id="reply-body" rows={8} value={body} onChange={(e) => setBody(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={openMailApp} disabled={body.trim().length < 2}>
                    Reply in email app
                  </Button>
                  {mailConfigured ? (
                    <Button type="button" variant="outline" onClick={() => void sendReply()} disabled={reply.isPending || body.trim().length < 2}>
                      Send from AAIRI (SMTP)
                    </Button>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted">
                  Reply opens your default email application with {item.email} and reference {item.enquiry_code} already filled in. That is not an email sent by this dashboard
                  {mailConfigured ? '. SMTP send remains available when credentials are configured.' : '. Configure SMTP_HOST and MAIL_FROM later to send from the server without changing this screen.'}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
