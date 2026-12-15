import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Handshake } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatDateTime } from '@/lib/format';

interface Investor {
  id: number;
  registration_code: string;
  full_name: string;
  organisation: string;
  email: string;
  investor_type: string;
  forum_interest: string[];
  ticket_size_range: string | null;
  notes: string | null;
  created_at: string;
}

export function InvestorsPage() {
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['operations-investors', search],
    queryFn: () => apiRequest<{ items: Investor[] }>(`/admin/investors?search=${encodeURIComponent(search)}`),
  });
  const items = query.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Investors" description="Investor interest registrations from the public site." />
      <Input placeholder="Search name, email or organisation" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
      {items.length === 0 ? (
        <EmptyState icon={Handshake} title="No investor interest yet" description="Registrations from the Investors pages appear here." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Investor</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Forums</TableHead>
              <TableHead>Received</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.registration_code}</TableCell>
                <TableCell>
                  {item.full_name}
                  <p className="text-xs text-fg-secondary">
                    {item.organisation} · {item.email}
                  </p>
                </TableCell>
                <TableCell>{item.investor_type}</TableCell>
                <TableCell className="text-sm">{(item.forum_interest || []).join(', ')}</TableCell>
                <TableCell className="text-fg-secondary">{formatDateTime(item.created_at)}</TableCell>
                <TableCell className="text-right">
                  <a
                    className="text-sm text-primary hover:underline"
                    href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Response to Your Enquiry (${item.registration_code})`)}`}
                  >
                    Reply
                  </a>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
