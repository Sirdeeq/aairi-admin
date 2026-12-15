import { Shield } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { formatStatus } from '@/lib/format';
import { useAdminTable } from '@/hooks/useAdminTable';

interface AuditItem {
  id: number;
  action: string;
  resourceType: string;
  resourceId: string | null;
  outcome: string;
  createdAt: string;
}

export function AuditLogsPage() {
  const table = useAdminTable<AuditItem>({ queryKey: 'audit-logs', path: '/admin/audit-logs' });
  return (
    <div className="space-y-8">
      <PageHeader
        title="Audit log"
        description="Sensitive payloads are not stored. Records cannot be edited from this workspace."
      />
      <DataTable
        columns={[
          { id: 'created_at', header: 'When', sortable: true, cell: (row) => new Date(row.createdAt).toLocaleString() },
          { id: 'action', header: 'Action', sortable: true, cell: (row) => <span className="font-medium">{row.action}</span> },
          {
            id: 'resource_type',
            header: 'Resource',
            sortable: true,
            cell: (row) => `${row.resourceType}${row.resourceId ? ` #${row.resourceId}` : ''}`,
          },
          {
            id: 'outcome',
            header: 'Outcome',
            sortable: true,
            cell: (row) => <Badge tone={row.outcome === 'success' ? 'success' : 'warning'}>{formatStatus(row.outcome)}</Badge>,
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
        searchPlaceholder="Search action or resource"
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={Shield}
        emptyTitle="No audit events match"
        emptyDescription="Administrative actions appear here after they occur."
      />
    </div>
  );
}
