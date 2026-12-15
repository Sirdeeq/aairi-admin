import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Banknote, FileText, Landmark, Receipt, Wallet } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/feedback/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/format';
import { SectionCard } from './finance-ui';

interface CurrencyTotal {
  currency: string;
  total: number | string;
}

interface Overview {
  invoiced: CurrencyTotal[];
  verified: CurrencyTotal[];
  outstanding: CurrencyTotal[];
  pendingBankVerifications: number;
  failedAttempts: number;
}

function moneyLine(rows: CurrencyTotal[]) {
  if (!rows?.length) return '—';
  return rows.map((row) => formatMoney(row.currency, row.total)).join(' · ');
}

const LINKS = [
  { href: '/finance/fees', label: 'Application fees', hint: 'Edit Early Bird, Minders and Regular dates', icon: Banknote },
  { href: '/finance/invoices', label: 'Invoices', hint: 'Issue checkout links for applications', icon: FileText },
  { href: '/finance/payments', label: 'Payments', hint: 'Flutterwave and SWIFT attempts', icon: Receipt },
  { href: '/finance/bank-transfers', label: 'Bank transfers', hint: 'Confirm funds from SWIFT proofs', icon: Landmark },
];

export function FinanceOverviewPage() {
  const query = useQuery({
    queryKey: ['finance-overview'],
    queryFn: () => apiRequest<Overview>('/admin/finance/overview'),
  });
  const settings = useQuery({
    queryKey: ['payment-settings'],
    queryFn: () => apiRequest<{ bankTransfer: Record<string, string> | null }>('/admin/finance/payment-settings'),
  });
  const data = query.data;
  const bank = settings.data?.bankTransfer;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        description="Live totals from MySQL. Flutterwave is recorded when the provider confirms it. SWIFT stays unpaid until finance confirms funds."
      />
      {query.isLoading && <Skeleton className="h-36" />}
      {query.isError && <ErrorState description="Unable to load finance totals." onRetry={() => void query.refetch()} />}
      {data && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Metric label="Invoiced" value={moneyLine(data.invoiced)} />
          <Metric label="Verified collected" value={moneyLine(data.verified)} />
          <Metric label="Outstanding" value={moneyLine(data.outstanding)} />
          <Metric label="SWIFT reviews" value={String(data.pendingBankVerifications)} hint="Waiting for confirmation" />
          <Metric label="Failed attempts" value={String(data.failedAttempts)} />
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              to={item.href}
              className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-hover"
            >
              <Icon className="h-4 w-4 text-primary" />
              <p className="mt-3 font-display text-sm font-semibold">{item.label}</p>
              <p className="mt-1 text-xs text-muted">{item.hint}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>

      <SectionCard title="Published SWIFT details" description="Shown on the public checkout for international transfers. The account number is not an IBAN.">
        {bank ? (
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <Detail label="Bank" value={bank.bankName} />
            <Detail label="Account name" value={bank.accountName} />
            <Detail label="Account number" value={bank.accountNumber} />
            <Detail label="SWIFT / BIC" value={bank.swiftBic} />
            <Detail label="Sort code" value={bank.sortCode} />
            <Detail label="Label" value={bank.label} />
          </dl>
        ) : (
          <p className="flex items-center gap-2 text-sm text-fg-secondary">
            <Wallet className="h-4 w-4" />
            No SWIFT details published yet.
          </p>
        )}
      </SectionCard>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-secondary">{label}</p>
      <p className="mt-2 font-display text-xl font-semibold tabular leading-tight">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 font-medium">{value || '—'}</dd>
    </div>
  );
}
