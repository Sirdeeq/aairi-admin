import { useQuery } from '@tanstack/react-query';
import { Receipt } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatMoney, formatStatus } from '@/lib/format';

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
  const query = useQuery({
    queryKey: ['finance-payments'],
    queryFn: () => apiRequest<{ payments: Attempt[] }>('/admin/finance/payments'),
  });
  const rows = query.data?.payments ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Payment attempts"
        description="Verified Flutterwave payments require a successful provider verify call. There are no simulated success states."
      />
      <Card className="p-0">
        {rows.length === 0 ? (
          <EmptyState icon={Receipt} title="No payment attempts" description="Attempts appear after checkout is started from an invoice link." />
        ) : (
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
              {rows.map((row) => (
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
                    <Badge tone={row.status === 'verified' ? 'success' : row.status === 'failed' ? 'error' : 'neutral'}>
                      {formatStatus(row.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular">{formatMoney(row.expected_currency, row.expected_amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
