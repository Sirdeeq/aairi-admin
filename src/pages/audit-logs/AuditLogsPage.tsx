import { useQuery } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatStatus } from '@/lib/format';

interface AuditItem {
  id: number;
  action: string;
  resourceType: string;
  resourceId: string | null;
  outcome: string;
  createdAt: string;
}

export function AuditLogsPage() {
  const query = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => apiRequest<{ items: AuditItem[]; total: number }>('/admin/audit-logs'),
  });
  const items = query.data?.items ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Audit log"
        description="Sensitive payloads are not stored. Records cannot be edited from this workspace."
      />
      <Card className="p-0">
        {items.length === 0 ? (
          <EmptyState icon={Shield} title="No audit events" description="Administrative actions will appear here after they occur." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Resource</TableHead>
                <TableHead>Outcome</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="tabular text-fg-secondary">{new Date(item.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="font-medium">{item.action}</TableCell>
                  <TableCell>
                    {item.resourceType}
                    {item.resourceId ? ` #${item.resourceId}` : ''}
                  </TableCell>
                  <TableCell>
                    <Badge tone={item.outcome === 'success' ? 'success' : 'warning'}>{formatStatus(item.outcome)}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
