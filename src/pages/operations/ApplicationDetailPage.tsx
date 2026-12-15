import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ErrorState } from '@/components/feedback/error-state';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';
import { toast } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';

interface Detail {
  item: {
    id: number;
    referenceNumber: string;
    applicantEmail: string;
    enterpriseName: string;
    countryOfOperation: string;
    primaryValueChain: string;
    status: string;
    createdAt: string;
    payload: Record<string, unknown>;
  };
  plan: { name: string; slug: string; amount: number | string; currency: string } | null;
  invoices: Array<{
    invoiceNumber: string;
    status: string;
    amountDue: number | string;
    amountPaid: number | string;
    currency: string;
    feeName: string;
    createdAt: string;
  }>;
  payments?: Array<{
    reference: string;
    method: string;
    status: string;
    invoiceNumber: string;
    invoiceStatus: string;
    amountReceived: number | string | null;
    expectedAmount: number | string;
    currency: string;
    providerTxId?: string | null;
    receiptNumber: string | null;
    collectedAt: string | null;
  }>;
  bankTransfers?: Array<{
    id: number;
    reviewStatus: string;
    attemptReference: string;
    senderAccountName: string;
    sendingBank: string;
    declaredAmount: number | string;
    declaredCurrency: string;
    verifiedBy: string | null;
    verifiedAt: string | null;
    reviewNotes: string | null;
    createdAt: string;
  }>;
  notes?: Array<{ id: number; body: string; created_at: string; actor_name: string | null }>;
  history?: Array<{
    id: number;
    from_status: string | null;
    to_status: string;
    created_at: string;
    actor_name: string | null;
  }>;
  notifications?: Array<{
    event_type: string;
    status: string;
    error_message?: string | null;
    created_at: string;
  }>;
}

const APPLICATION_STATUSES = ['received', 'under_review', 'information_required', 'shortlisted', 'approved', 'not_selected'];

function valueText(value: unknown): string {
  if (value == null || value === '') return '—';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function SectionBlock({ title, data }: { title: string; data: unknown }) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const entries = Object.entries(data as Record<string, unknown>).filter(([key]) => key !== 'captchaToken');
  return (
    <Card>
      <h2 className="font-display text-sm font-semibold">{title}</h2>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        {entries.map(([key, value]) => (
          <div key={key}>
            <dt className="text-xs uppercase tracking-wide text-fg-secondary">{formatStatus(key)}</dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm">{valueText(value)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function ApplicationDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const canStatus = useAuthStore((s) => s.hasPermission('applications.status'));
  const canNotes = useAuthStore((s) => s.hasPermission('applications.notes'));
  const query = useQuery({
    queryKey: ['operations-application', id],
    queryFn: () => apiRequest<Detail>(`/admin/applications/${id}`),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => apiRequest(`/admin/applications/${id}/status`, { method: 'PATCH', body: { status } }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Application status updated' });
      void queryClient.invalidateQueries({ queryKey: ['operations-application', id] });
      void queryClient.invalidateQueries({ queryKey: ['operations-applications'] });
    },
  });

  const retryNotification = useMutation({
    mutationFn: (eventType: string) =>
      apiRequest<{ sent?: boolean; reason?: string }>(`/admin/notifications/retry`, {
        method: 'POST',
        body: { eventType, reference: query.data?.item.referenceNumber },
      }),
    onSuccess: (data: { sent?: boolean; reason?: string }) => {
      toast({
        tone: data.sent ? 'success' : 'info',
        title: data.sent ? 'Notification resent' : 'Notification not sent',
        description: data.reason || undefined,
      });
      void queryClient.invalidateQueries({ queryKey: ['operations-application', id] });
    },
  });

  const noteMutation = useMutation({
    mutationFn: () => apiRequest(`/admin/applications/${id}/notes`, { method: 'POST', body: { body: note.trim() } }),
    onSuccess: () => {
      setNote('');
      toast({ tone: 'success', title: 'Note saved' });
      void queryClient.invalidateQueries({ queryKey: ['operations-application', id] });
    },
  });

  if (query.isError) return <ErrorState description="Unable to load this application." onRetry={() => void query.refetch()} />;
  if (!query.data) return <p className="text-sm text-fg-secondary">Loading…</p>;

  const { item, plan, invoices, payments = [], bankTransfers = [], notes = [], history = [], notifications = [] } = query.data;
  const payload = item.payload || {};
  const paid = invoices.some((row) => row.status === 'paid');

  return (
    <div className="space-y-6">
      <PageHeader
        title={item.enterpriseName}
        description={`${item.referenceNumber} · ${item.applicantEmail}`}
        actions={
          <Button asChild variant="outline">
            <Link to="/applications">Back to list</Link>
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={paid ? 'success' : 'warning'}>{paid ? 'Payment: Paid' : `Payment: ${formatStatus(invoices[0]?.status || 'unpaid')}`}</Badge>
        <Badge>Application: {formatStatus(item.status)}</Badge>
        <span className="text-sm text-fg-secondary">{formatDateTime(item.createdAt)}</span>
        {canStatus && (
          <Select value={item.status} onChange={(e) => statusMutation.mutate(e.target.value)} className="w-64">
            {APPLICATION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </Select>
        )}
      </div>
      <Card>
        <h2 className="font-display text-sm font-semibold">Plan and payment</h2>
        <p className="mt-2 text-sm">
          Selected plan:{' '}
          <strong>
            {plan?.name || (typeof payload.selectedPlanSlug === 'string' ? payload.selectedPlanSlug : '') || 'None'}
          </strong>
          {plan ? ` · ${formatMoney(plan.currency, plan.amount)}` : ''}
        </p>
        {invoices.length === 0 ? (
          <p className="mt-2 text-sm text-fg-secondary">No invoice yet. Issue one from Finance using this reference.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {invoices.map((invoice) => (
              <li key={invoice.invoiceNumber}>
                {invoice.invoiceNumber} · {invoice.feeName} · {formatStatus(invoice.status)} ·{' '}
                {formatMoney(invoice.currency, invoice.amountPaid)} / {formatMoney(invoice.currency, invoice.amountDue)}
              </li>
            ))}
          </ul>
        )}
        {payments.length > 0 && (
          <ul className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
            {payments.map((payment) => (
              <li key={payment.reference}>
                <span className="font-medium">{payment.reference}</span>
                {' · '}
                {formatStatus(payment.method)}
                {' · '}
                {formatStatus(payment.status)}
                {payment.receiptNumber ? ` · Receipt ${payment.receiptNumber}` : ''}
                {payment.amountReceived != null
                  ? ` · ${formatMoney(payment.currency, payment.amountReceived)}`
                  : ` · ${formatMoney(payment.currency, payment.expectedAmount)}`}
                {payment.collectedAt ? ` · ${formatDateTime(payment.collectedAt)}` : ''}
                {payment.providerTxId ? ` · Flutterwave ${payment.providerTxId}` : ''}
              </li>
            ))}
          </ul>
        )}
        {bankTransfers.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
            <p className="font-medium">Direct bank transfers</p>
            {bankTransfers.map((row) => (
              <p key={row.id}>
                {row.attemptReference} · {row.senderAccountName} · {row.sendingBank} · {formatStatus(row.reviewStatus)}
                {row.verifiedBy ? ` · verified by ${row.verifiedBy}` : ''}
                {row.verifiedAt ? ` · ${formatDateTime(row.verifiedAt)}` : ''}
              </p>
            ))}
            <Button asChild variant="outline" size="sm">
              <Link to="/finance/bank-transfers">Review bank transfer evidence</Link>
            </Button>
          </div>
        )}
      </Card>
      <Card>
        <h2 className="font-display text-sm font-semibold">Staff notifications</h2>
        {notifications.length === 0 ? (
          <p className="mt-2 text-sm text-fg-secondary">No notification log yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {notifications.map((entry) => (
              <li key={`${entry.event_type}-${entry.created_at}`}>
                {entry.event_type} · {formatStatus(entry.status)}
                {entry.error_message ? ` · ${entry.error_message}` : ''} · {formatDateTime(entry.created_at)}
                {entry.status !== 'sent' ? (
                  <>
                    {' '}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => retryNotification.mutate(entry.event_type)}
                      disabled={retryNotification.isPending}
                    >
                      Retry
                    </Button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <h2 className="font-display text-sm font-semibold">Application history</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-fg-secondary">No status changes recorded yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {history.map((entry) => (
              <li key={entry.id}>
                {formatStatus(entry.from_status || 'received')} → {formatStatus(entry.to_status)} · {entry.actor_name || 'Staff'} ·{' '}
                {formatDateTime(entry.created_at)}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <h2 className="font-display text-sm font-semibold">Internal notes</h2>
        {notes.length === 0 ? <p className="mt-2 text-sm text-fg-secondary">No internal notes yet.</p> : null}
        <ul className="mt-3 space-y-3">
          {notes.map((entry) => (
            <li key={entry.id} className="rounded-md border border-border p-3 text-sm">
              <p className="text-xs text-fg-secondary">
                {formatDateTime(entry.created_at)} · {entry.actor_name || 'Staff'}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{entry.body}</p>
            </li>
          ))}
        </ul>
        {canNotes && (
          <div className="mt-4 space-y-2">
            <Label htmlFor="app-note">Add a note</Label>
            <Textarea id="app-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
            <Button type="button" disabled={note.trim().length < 2 || noteMutation.isPending} onClick={() => noteMutation.mutate()}>
              Save note
            </Button>
          </div>
        )}
      </Card>
      {Object.entries(payload)
        .filter(([key]) => key !== 'selectedPlanSlug' && key !== 'captchaToken')
        .map(([key, value]) => (
          <SectionBlock key={key} title={formatStatus(key)} data={value} />
        ))}
    </div>
  );
}
