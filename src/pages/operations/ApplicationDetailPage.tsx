import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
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
    receiptNumber: string | null;
    collectedAt: string | null;
  }>;
}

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
  const canStatus = useAuthStore((s) => s.hasPermission('applications.status'));
  const query = useQuery({
    queryKey: ['operations-application', id],
    queryFn: () => apiRequest<Detail>(`/admin/applications/${id}`),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => apiRequest(`/admin/applications/${id}/status`, { method: 'PATCH', body: { status } }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Status updated' });
      void queryClient.invalidateQueries({ queryKey: ['operations-application', id] });
      void queryClient.invalidateQueries({ queryKey: ['operations-applications'] });
    },
  });

  if (query.isError) return <ErrorState description="Unable to load this application." onRetry={() => void query.refetch()} />;
  if (!query.data) return <p className="text-sm text-fg-secondary">Loading…</p>;

  const { item, plan, invoices, payments = [] } = query.data;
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
        <Badge tone={paid ? 'success' : 'warning'}>{paid ? 'Paid' : 'Unpaid'}</Badge>
        <Badge>{formatStatus(item.status)}</Badge>
        <span className="text-sm text-fg-secondary">{formatDateTime(item.createdAt)}</span>
        {canStatus && (
          <Select value={item.status} onChange={(e) => statusMutation.mutate(e.target.value)} className="w-48">
            {['received', 'under_review', 'shortlisted', 'not_selected'].map((value) => (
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
              </li>
            ))}
          </ul>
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
