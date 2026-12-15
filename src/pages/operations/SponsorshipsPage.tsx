import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/feedback/empty-state';
import { formatDateTime } from '@/lib/format';

interface Sponsorship {
  id: number;
  sponsorship_code: string;
  full_name: string;
  organisation: string;
  email: string;
  focus_area: string;
  request_prospectus: number | boolean;
  message: string;
  created_at: string;
}

export function SponsorshipsPage() {
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['operations-sponsorships', search],
    queryFn: () => apiRequest<{ items: Sponsorship[] }>(`/admin/sponsorships?search=${encodeURIComponent(search)}`),
  });
  const items = query.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Sponsorships" description="Sponsorship enquiries from the public site." />
      <Input placeholder="Search name, email or organisation" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
      {items.length === 0 ? (
        <EmptyState icon={Landmark} title="No sponsorship enquiries yet" description="Public sponsorship form submissions appear here." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Organisation</TableHead>
              <TableHead>Focus</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Received</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.sponsorship_code}</TableCell>
                <TableCell>
                  {item.organisation}
                  <p className="text-xs text-fg-secondary">
                    {item.full_name} · {item.email}
                  </p>
                </TableCell>
                <TableCell>{item.focus_area}</TableCell>
                <TableCell className="max-w-md whitespace-pre-wrap text-sm">{item.message}</TableCell>
                <TableCell className="text-fg-secondary">{formatDateTime(item.created_at)}</TableCell>
                <TableCell className="text-right">
                  <a
                    className="text-sm text-primary hover:underline"
                    href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Response to Your Enquiry (${item.sponsorship_code})`)}`}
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
