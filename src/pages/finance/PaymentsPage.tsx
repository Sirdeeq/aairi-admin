import { useState } from 'react';
import { Receipt } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';
import { downloadCsv, useAdminTable } from '@/hooks/useAdminTable';
import { toast } from '@/stores/toastStore';
import { moneyTone } from './finance-ui';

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
  const [status, setStatus] = useState('');
  const table = useAdminTable<Attempt>({
    queryKey: 'finance-payments',
    path: '/admin/finance/payments',
    filters: { status },
    wrapItems: (data) => ((data as { payments?: Attempt[]; items?: Attempt[] } | undefined)?.payments ||
      (data as { items?: Attempt[] } | undefined)?.items ||
      []) as Attempt[],
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Every checkout attempt is stored. Flutterwave is marked verified after the provider confirms funds. SWIFT stays unpaid until finance approves proof."
      />
      <DataTable
        columns={[
          {
            id: 'reference',
            header: 'Reference',
            sortable: true,
            cell: (row) => (
              <div>
                <span className="font-medium">{row.reference}</span>
                <div className="text-xs text-fg-secondary">{row.invoice_number}</div>
              </div>
            ),
          },
          {
            id: 'enterprise_name',
            header: 'Applicant',
            sortable: true,
            cell: (row) => (
              <div>
                {row.enterprise_name}
                <div className="text-xs text-fg-secondary">
                  {row.application_reference}
                  {row.fee_name ? ` · ${row.fee_name}` : ''}
                </div>
              </div>
            ),
          },
          { id: 'method', header: 'Method', sortable: true, cell: (row) => formatStatus(row.method) },
          {
            id: 'status',
            header: 'Status',
            sortable: true,
            cell: (row) => <Badge tone={moneyTone(row.status)}>{formatStatus(row.status)}</Badge>,
          },
          {
            id: 'receipt_number',
            header: 'Receipt',
            cell: (row) =>
              row.receipt_number ? (
                <div>
                  <span className="font-medium">{row.receipt_number}</span>
                  <div className="text-xs text-fg-secondary">{formatDateTime(row.collected_at)}</div>
                </div>
              ) : (
                '—'
              ),
          },
          {
            id: 'expected_amount',
            header: 'Amount',
            sortable: true,
            cell: (row) => formatMoney(row.expected_currency, row.amount_received ?? row.expected_amount),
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
        searchPlaceholder="Search reference, invoice, receipt or enterprise"
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={Receipt}
        emptyTitle="No payment attempts match"
        emptyDescription="Attempts appear after an applicant opens an invoice checkout link."
        filters={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-52">
            <option value="">All statuses</option>
            {['verified', 'pending', 'awaiting_verification', 'initiated', 'failed', 'rejected'].map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </Select>
        }
        toolbar={
          <Button type="button" variant="outline" onClick={() => downloadCsv(`/admin/finance/payments/export?${table.params}`, 'aairi-payments.csv').catch((err) => toast({ tone: 'error', title: String(err.message) }))}>
            Export CSV
          </Button>
        }
      />
    </div>
  );
}
