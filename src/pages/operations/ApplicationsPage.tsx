import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { formatDateTime, formatStatus } from '@/lib/format';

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
}

export function ApplicationsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const query = useQuery({
    queryKey: ['operations-applications', search, status],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      params.set('pageSize', '50');
      return apiRequest<{ items: ApplicationRow[]; total: number }>(`/admin/applications?${params.toString()}`);
    },
  });
  const items = query.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applications"
        description="Live submissions from the public Founder Diagnostic form, with selected plan and payment status."
      />
      <div className="flex flex-wrap gap-2">
        <Input placeholder="Search reference, enterprise or email" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['received', 'under_review', 'information_required', 'shortlisted', 'approved', 'not_selected'].map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </Select>
      </div>
      {query.isError && <ErrorState description="Unable to load applications." onRetry={() => void query.refetch()} />}
      {!query.isLoading && items.length === 0 && (
        <EmptyState icon={ClipboardList} title="No applications yet" description="Submitted forms from the AAIRI website appear here." />
      )}
      {items.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Enterprise</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Link to={`/applications/${item.id}`} className="font-medium hover:underline">
                    {item.referenceNumber}
                  </Link>
                </TableCell>
                <TableCell>
                  {item.enterpriseName}
                  <p className="text-xs text-fg-secondary">{item.applicantEmail}</p>
                </TableCell>
                <TableCell>{item.planName || '—'}</TableCell>
                <TableCell>
                  <Badge tone={item.paymentStatus === 'paid' ? 'success' : item.paymentStatus === 'unpaid' ? 'warning' : 'neutral'}>
                    {formatStatus(item.paymentStatus)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge tone={item.status === 'shortlisted' ? 'success' : item.status === 'not_selected' ? 'error' : 'neutral'}>
                    {formatStatus(item.status)}
                  </Badge>
                </TableCell>
                <TableCell className="text-fg-secondary">{formatDateTime(item.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
