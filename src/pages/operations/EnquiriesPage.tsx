import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatDateTime } from '@/lib/format';

interface Enquiry {
  id: number;
  enquiry_code: string;
  full_name: string;
  organisation: string | null;
  email: string;
  category: string;
  message: string;
  created_at: string;
}

export function EnquiriesPage() {
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['operations-enquiries', search],
    queryFn: () => apiRequest<{ items: Enquiry[] }>(`/admin/enquiries?search=${encodeURIComponent(search)}`),
  });
  const items = query.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Enquiries" description="Contact forms submitted on the AAIRI website." />
      <Input placeholder="Search name, email or code" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
      {items.length === 0 ? (
        <EmptyState icon={ScrollText} title="No enquiries yet" description="Public contact submissions appear here." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>From</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Received</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.enquiry_code}</TableCell>
                <TableCell>
                  {item.full_name}
                  <p className="text-xs text-fg-secondary">{item.email}</p>
                </TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell className="max-w-md whitespace-pre-wrap text-sm">{item.message}</TableCell>
                <TableCell className="text-fg-secondary">{formatDateTime(item.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
