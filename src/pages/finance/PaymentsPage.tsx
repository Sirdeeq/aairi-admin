import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Receipt } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatMoney, formatStatus } from '@/lib/format';
import { FilterChip, moneyTone, SectionCard } from './finance-ui';

interface Attempt {
  id: number;
  reference: string;
  method: string;
  status: string;
  expected_amount: number | string;
  expected_currency: string;
  invoice_number: string;
  enterprise_name: string;
  fee_name?: string;
  application_reference?: string;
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
      return [row.reference, row.invoice_number, row.enterprise_name, row.fee_name, row.application_reference]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, status]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Attempts appear after checkout starts. Flutterwave is only marked verified after the provider confirms it. There are no simulated successes."
      />
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Search reference, invoice or enterprise" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        {['', 'verified', 'failed', 'pending', 'awaiting_verification', 'initiated'].map((value) => (
          <FilterChip key={value || 'all'} active={status === value} onClick={() => setStatus(value)}>
            {value ? formatStatus(value) : 'All statuses'}
          </FilterChip>
        ))}
      </div>
      {filtered.length === 0 ? (
        <SectionCard>
          <EmptyState icon={Receipt} title="No payment attempts" description="Attempts appear after an applicant opens an invoice checkout link." />
        </SectionCard>
      ) : (
        <SectionCard className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.reference}</TableCell>
                  <TableCell>
                    {row.invoice_number}
                    <div className="text-xs text-fg-secondary">
                      {row.enterprise_name}
                      {row.fee_name ? ` · ${row.fee_name}` : ''}
                      {row.application_reference ? ` · ${row.application_reference}` : ''}
                    </div>
                  </TableCell>
                  <TableCell>{formatStatus(row.method)}</TableCell>
                  <TableCell>
                    <Badge tone={moneyTone(row.status)}>{formatStatus(row.status)}</Badge>
                  </TableCell>
                  <TableCell className="tabular">{formatMoney(row.expected_currency, row.expected_amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      )}
    </div>
  );
}
