import { useQuery } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Kpi, KpiGrid } from '@/components/shared/kpi';
import { ErrorState } from '@/components/feedback/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { formatMoney } from '@/lib/format';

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
  if (rows.length === 0) return '—';
  return rows.map((row) => formatMoney(row.currency, row.total)).join(' · ');
}

export function FinanceOverviewPage() {
  const query = useQuery({
    queryKey: ['finance-overview'],
    queryFn: () => apiRequest<Overview>('/admin/finance/overview'),
  });
  const settings = useQuery({
    queryKey: ['payment-settings'],
    queryFn: () => apiRequest<{ bankTransfer: Record<string, string> | null }>('/admin/finance/payment-settings'),
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Finance"
        description="Totals are shown per currency. Flutterwave stays disabled until sandbox keys are configured. SWIFT proofs remain unpaid until finance confirms funds."
      />
      {query.isLoading && <Skeleton className="h-28" />}
      {query.isError && <ErrorState description="Unable to load finance totals." onRetry={() => void query.refetch()} />}
      {query.data && (
        <KpiGrid>
          <Kpi label="Invoiced" value={moneyLine(query.data.invoiced)} />
          <Kpi label="Verified collected" value={moneyLine(query.data.verified)} />
          <Kpi label="Outstanding" value={moneyLine(query.data.outstanding)} />
          <Kpi label="Pending SWIFT reviews" value={query.data.pendingBankVerifications} />
          <Kpi label="Failed attempts" value={query.data.failedAttempts} className="sm:col-span-2 xl:col-span-1" />
        </KpiGrid>
      )}
      {settings.data?.bankTransfer && (
        <Card>
          <div className="flex items-start gap-3">
            <Landmark className="mt-0.5 h-4 w-4 text-primary" />
            <div>
              <p className="text-sm font-semibold">Published SWIFT details</p>
              <p className="mt-1 text-sm text-fg-secondary">
                {settings.data.bankTransfer.bankName} · {settings.data.bankTransfer.accountName} ·{' '}
                {settings.data.bankTransfer.accountNumber} · SWIFT {settings.data.bankTransfer.swiftBic}
              </p>
              <p className="mt-2 text-xs text-muted">The account number is not an IBAN.</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
