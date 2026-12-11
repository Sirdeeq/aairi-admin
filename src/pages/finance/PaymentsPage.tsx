import { useMemo, useState } from 'react';
import { Receipt } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/services/api/client';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';
import { FilterChip, moneyTone, SectionCard } from './finance-ui';

interface Attempt {
  id: number;
  reference: string;
  method: string;
  status: string;
  expected_amount: number | string;
  expected_currency: string;
  invoice_number: string;
  invoice_status?: string;
  enterprise_name: string;
  fee_name?: string;
  application_reference?: string;
  receipt_number?: string | null;
  amount_received?: number | string | null;
  collected_at?: string | null;
}

export function PaymentsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const query = useQuery({
    queryKey: ['finance-payments'],
    queryFn: () => apiRequest<{ payments: Attempt[] }>('/admin/finance/payments'),
  });
  const rows = query.data?.payments ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (!term) return true;
      return [
        row.reference,
        row.invoice_number,
        row.enterprise_name,
        row.fee_name,
        row.application_reference,
        row.receipt_number,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, status]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Every checkout attempt is stored. Flutterwave is marked verified after the provider confirms funds. SWIFT stays unpaid until finance approves proof."
      />
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search reference, receipt, invoice or enterprise"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        {['', 'verified', 'pending', 'awaiting_verification', 'initiated', 'failed'].map((value) => (
          <FilterChip key={value || 'all'} active={status === value} onClick={() => setStatus(value)}>
            {value ? formatStatus(value) : 'All statuses'}
          </FilterChip>
        ))}
      </div>
      {filtered.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={Receipt}
            title="No payment attempts"
            description="Attempts appear after an applicant opens an invoice checkout link."
          />
        </SectionCard>
      ) : (
        <SectionCard className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Applicant</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Receipt</TableHead>
                <TableHead>Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">
                    {row.reference}
                    <div className="text-xs text-fg-secondary">{row.invoice_number}</div>
                  </TableCell>
                  <TableCell>
                    {row.enterprise_name}
                    <div className="text-xs text-fg-secondary">
                      {row.application_reference}
                      {row.fee_name ? ` · ${row.fee_name}` : ''}
                    </div>
                  </TableCell>
                  <TableCell>{formatStatus(row.method)}</TableCell>
                  <TableCell>
                    <Badge tone={moneyTone(row.status)}>{formatStatus(row.status)}</Badge>
                    {row.invoice_status ? (
                      <div className="mt-1 text-[11px] text-fg-secondary">Invoice {formatStatus(row.invoice_status)}</div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {row.receipt_number ? (
                      <>
                        <span className="font-medium">{row.receipt_number}</span>
                        <div className="text-xs text-fg-secondary">{formatDateTime(row.collected_at)}</div>
                      </>
                    ) : (
                      <span className="text-fg-secondary">—</span>
                    )}
                  </TableCell>
                  <TableCell className="tabular">
                    {formatMoney(row.expected_currency, row.amount_received ?? row.expected_amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      )}
    </div>
  );
}
