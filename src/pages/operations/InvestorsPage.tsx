import { Handshake } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { downloadCsv, useAdminTable } from '@/hooks/useAdminTable';
import { toast } from '@/stores/toastStore';

interface Investor {
  id: number;
  registration_code: string;
  full_name: string;
  organisation: string;
  email: string;
  phone?: string | null;
  investor_type: string;
  forum_interest: string[];
  created_at: string;
}

export function InvestorsPage() {
  const table = useAdminTable<Investor>({ queryKey: 'operations-investors', path: '/admin/investors' });
  return (
    <div className="space-y-6">
      <PageHeader title="Investors" description="Investor interest registrations from the public site." />
      <DataTable
        columns={[
          { id: 'registration_code', header: 'Code', sortable: true, cell: (row) => <span className="font-medium">{row.registration_code}</span> },
          {
            id: 'full_name',
            header: 'Investor',
            sortable: true,
            cell: (row) => (
              <div>
                {row.full_name}
                <p className="text-xs text-fg-secondary">
                  {row.organisation} · {row.email}
                </p>
              </div>
            ),
          },
          { id: 'investor_type', header: 'Type', sortable: true, cell: (row) => row.investor_type },
          { id: 'forum_interest', header: 'Forums', cell: (row) => (row.forum_interest || []).join(', ') },
          { id: 'created_at', header: 'Received', sortable: true, cell: (row) => formatDateTime(row.created_at) },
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
        searchPlaceholder="Search name, email, phone or organisation"
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={Handshake}
        emptyTitle="No investor records match"
        emptyDescription="Registrations from the Investors pages appear here."
        toolbar={
          <Button type="button" variant="outline" onClick={() => downloadCsv(`/admin/investors/export?${table.params}`, 'aairi-investors.csv').catch((err) => toast({ tone: 'error', title: String(err.message) }))}>
            Export CSV
          </Button>
        }
        actions={[
          {
            label: 'Reply in email app',
            onSelect: (row) => {
              window.location.href = `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(`Response to Your Enquiry (${row.registration_code})`)}`;
            },
          },
        ]}
      />
    </div>
  );
}
