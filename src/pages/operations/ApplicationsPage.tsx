import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { formatDateTime, formatStatus } from '@/lib/format';
import { downloadCsv, useAdminTable } from '@/hooks/useAdminTable';
import { toast } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';

interface ApplicationRow {
  id: number;
  referenceNumber: string;
  applicantEmail: string;
  enterpriseName: string;
  countryOfOperation: string;
  status: string;
  createdAt: string;
  planName: string | null;
  paymentStatus: string;
  notification?: { status: string } | null;
}

export function ApplicationsPage() {
  const navigate = useNavigate();
  const canExport = useAuthStore((s) => s.hasPermission('applications.export'));
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const table = useAdminTable<ApplicationRow>({
    queryKey: 'operations-applications',
    path: '/admin/applications',
    filters: { status, paymentStatus, from, to },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applications"
        description="Live submissions from the public Founder Diagnostic form, with selected plan and payment status."
      />
      <DataTable
        columns={[
          {
            id: 'referenceNumber',
            header: 'Reference',
            sortable: true,
            cell: (row) => <span className="font-medium">{row.referenceNumber}</span>,
          },
          {
            id: 'enterpriseName',
            header: 'Enterprise',
            sortable: true,
            cell: (row) => (
              <div>
                {row.enterpriseName}
                <p className="text-xs text-fg-secondary">{row.applicantEmail}</p>
              </div>
            ),
          },
          { id: 'planName', header: 'Plan', cell: (row) => row.planName || '—' },
          {
            id: 'paymentStatus',
            header: 'Payment',
            cell: (row) => (
              <Badge tone={row.paymentStatus === 'paid' ? 'success' : row.paymentStatus === 'unpaid' ? 'warning' : 'neutral'}>
                {formatStatus(row.paymentStatus)}
              </Badge>
            ),
          },
          {
            id: 'status',
            header: 'Status',
            sortable: true,
            cell: (row) => (
              <Badge tone={row.status === 'approved' || row.status === 'shortlisted' ? 'success' : row.status === 'not_selected' ? 'error' : 'neutral'}>
                {formatStatus(row.status)}
              </Badge>
            ),
          },
          {
            id: 'created_at',
            header: 'Submitted',
            sortable: true,
            cell: (row) => <span className="text-fg-secondary">{formatDateTime(row.createdAt)}</span>,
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
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={ClipboardList}
        emptyTitle="No applications match"
        emptyDescription="Try another search or clear the filters."
        filters={
          <>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-48">
              <option value="">All application statuses</option>
              {['received', 'under_review', 'information_required', 'shortlisted', 'approved', 'not_selected'].map((value) => (
                <option key={value} value={value}>
                  {formatStatus(value)}
                </option>
              ))}
            </Select>
            <Select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-44">
              <option value="">All payment statuses</option>
              {['unpaid', 'pending', 'paid', 'awaiting_verification', 'failed'].map((value) => (
                <option key={value} value={value}>
                  {formatStatus(value)}
                </option>
              ))}
            </Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            {(status || paymentStatus || from || to) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStatus('');
                  setPaymentStatus('');
                  setFrom('');
                  setTo('');
                }}
              >
                Clear filters
              </Button>
            )}
          </>
        }
        toolbar={
          canExport ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                downloadCsv(`/admin/applications/export?${table.params}`, 'aairi-applications.csv').catch((err) =>
                  toast({ tone: 'error', title: err instanceof Error ? err.message : 'Export failed' }),
                )
              }
            >
              Export CSV
            </Button>
          ) : null
        }
        actions={[
          { label: 'View', onSelect: (row) => navigate(`/applications/${row.id}`) },
        ]}
      />
    </div>
  );
}
