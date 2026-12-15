import { Landmark } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { downloadCsv, useAdminTable } from '@/hooks/useAdminTable';
import { toast } from '@/stores/toastStore';

interface Sponsorship {
  id: number;
  sponsorship_code: string;
  full_name: string;
  organisation: string;
  email: string;
  focus_area: string;
  message: string;
  created_at: string;
}

export function SponsorshipsPage() {
  const table = useAdminTable<Sponsorship>({ queryKey: 'operations-sponsorships', path: '/admin/sponsorships' });
  return (
    <div className="space-y-6">
      <PageHeader title="Sponsorships" description="Sponsorship enquiries from the public site." />
      <DataTable
        columns={[
          { id: 'sponsorship_code', header: 'Code', sortable: true, cell: (row) => <span className="font-medium">{row.sponsorship_code}</span> },
          {
            id: 'organisation',
            header: 'Organisation',
            sortable: true,
            cell: (row) => (
              <div>
                {row.organisation}
                <p className="text-xs text-fg-secondary">
                  {row.full_name} · {row.email}
                </p>
              </div>
            ),
          },
          { id: 'focus_area', header: 'Focus', sortable: true, cell: (row) => row.focus_area },
          { id: 'message', header: 'Message', className: 'max-w-sm whitespace-pre-wrap', cell: (row) => row.message },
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
        searchPlaceholder="Search name, email or organisation"
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={Landmark}
        emptyTitle="No sponsorship records match"
        emptyDescription="Public sponsorship form submissions appear here."
        toolbar={
          <Button type="button" variant="outline" onClick={() => downloadCsv(`/admin/sponsorships/export?${table.params}`, 'aairi-sponsorships.csv').catch((err) => toast({ tone: 'error', title: String(err.message) }))}>
            Export CSV
          </Button>
        }
        actions={[
          {
            label: 'Reply in email app',
            onSelect: (row) => {
              window.location.href = `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(`Response to Your Enquiry (${row.sponsorship_code})`)}`;
            },
          },
        ]}
      />
    </div>
  );
}
