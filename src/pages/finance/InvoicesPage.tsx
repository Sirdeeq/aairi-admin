import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney, formatStatus } from '@/lib/format';

interface Invoice {
  id: number;
  invoice_number: string;
  status: string;
  amount_due: number | string;
  currency: string;
  application_reference: string;
  enterprise_name: string;
  fee_name?: string;
}

interface Fee {
  id: number;
  name: string;
  is_published: number;
  currency: string;
  amount: number | string;
}

export function InvoicesPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [applicationReference, setApplicationReference] = useState('');
  const [feeId, setFeeId] = useState('');
  const [issuedLink, setIssuedLink] = useState<string | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['finance-invoices'],
    queryFn: () => apiRequest<{ invoices: Invoice[] }>('/admin/finance/invoices'),
  });
  const feesQuery = useQuery({
    queryKey: ['finance-fees'],
    queryFn: () => apiRequest<{ fees: Fee[] }>('/admin/finance/fees'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ checkoutPath: string }>('/admin/finance/invoices', {
        method: 'POST',
        body: { applicationReference, feeId: Number(feeId) },
      }),
    onSuccess: (result) => {
      setIssuedLink(result.checkoutPath);
      toast({ tone: 'success', title: 'Invoice issued', description: 'Share the checkout path, not the invoice number, as access.' });
      void queryClient.invalidateQueries({ queryKey: ['finance-invoices'] });
    },
  });

  const invoices = invoicesQuery.data?.invoices ?? [];
  const publishedFees = (feesQuery.data?.fees || []).filter((fee) => fee.is_published);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Invoices"
        description="Checkout links use unguessable tokens. Do not treat the invoice number as an access credential."
      />
      {hasPermission('invoices.create') && (
        <Card>
          <form
            className="grid gap-3 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate();
            }}
          >
            <div>
              <Label>Application reference</Label>
              <Input value={applicationReference} onChange={(e) => setApplicationReference(e.target.value)} required />
            </div>
            <div>
              <Label>Published fee</Label>
              <Select value={feeId} onChange={(e) => setFeeId(e.target.value)} required>
                <option value="">Select fee</option>
                {publishedFees.map((fee) => (
                  <option key={fee.id} value={fee.id}>
                    {fee.name} ({formatMoney(fee.currency, fee.amount)})
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={createMutation.isPending || !feeId}>
                Issue invoice
              </Button>
            </div>
          </form>
          {createMutation.isError && <p className="mt-2 text-sm text-error">{createMutation.error.message}</p>}
          {issuedLink && <p className="mt-3 break-all text-sm">Checkout path: {issuedLink}</p>}
        </Card>
      )}
      <Card className="p-0">
        {invoices.length === 0 ? (
          <EmptyState icon={FileText} title="No invoices" description="Issue an invoice against a published fee and an existing application." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Application</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                  <TableCell>
                    {invoice.application_reference}
                    <div className="text-xs text-fg-secondary">
                      {invoice.enterprise_name}
                      {invoice.fee_name ? ` · ${invoice.fee_name}` : ''}
                    </div>
                  </TableCell>
                  <TableCell className="tabular">{formatMoney(invoice.currency, invoice.amount_due)}</TableCell>
                  <TableCell>
                    <Badge tone={invoice.status === 'paid' ? 'success' : 'warning'}>{formatStatus(invoice.status)}</Badge>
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
