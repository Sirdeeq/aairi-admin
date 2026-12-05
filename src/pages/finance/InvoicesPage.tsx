import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, FileText, Plus } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney, formatStatus } from '@/lib/format';
import { FieldHint, FilterChip, moneyTone, SectionCard } from './finance-ui';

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
  is_published: number | boolean;
  currency: string;
  amount: number | string;
}

export function InvoicesPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [applicationReference, setApplicationReference] = useState('');
  const [feeId, setFeeId] = useState('');
  const [issuedLink, setIssuedLink] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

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
      toast({ tone: 'success', title: 'Invoice issued' });
      void queryClient.invalidateQueries({ queryKey: ['finance-invoices'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Could not issue invoice' }),
  });

  const invoices = invoicesQuery.data?.invoices ?? [];
  const publishedFees = (feesQuery.data?.fees || []).filter((fee) => fee.is_published);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return invoices.filter((row) => {
      if (status && row.status !== status) return false;
      if (!term) return true;
      return [row.invoice_number, row.application_reference, row.enterprise_name, row.fee_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [invoices, search, status]);

  async function copyLink() {
    if (!issuedLink) return;
    await navigator.clipboard.writeText(issuedLink);
    toast({ tone: 'success', title: 'Checkout path copied' });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Share the checkout path, not the invoice number. The number is not an access credential."
        actions={
          hasPermission('invoices.create') ? (
            <Button
              type="button"
              onClick={() => {
                setIssuedLink(null);
                setOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Issue invoice
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Search invoice, application or enterprise" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        {['', 'unpaid', 'paid', 'overdue', 'cancelled'].map((value) => (
          <FilterChip key={value || 'all'} active={status === value} onClick={() => setStatus(value)}>
            {value ? formatStatus(value) : 'All statuses'}
          </FilterChip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <SectionCard>
          <EmptyState icon={FileText} title="No invoices" description="Issue an invoice against a published plan and an existing application." />
        </SectionCard>
      ) : (
        <SectionCard className="p-0 overflow-hidden">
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
              {filtered.map((invoice) => (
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
                    <Badge tone={moneyTone(invoice.status)}>{formatStatus(invoice.status)}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Issue invoice" className="max-w-lg">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate();
            }}
          >
            <div>
              <Label htmlFor="inv-ref">Application reference</Label>
              <Input
                id="inv-ref"
                value={applicationReference}
                onChange={(e) => setApplicationReference(e.target.value)}
                placeholder="AAIRI-2026-00001"
                required
              />
              <FieldHint>Must match a submitted application. The invoice is emailed via the checkout path, not this number.</FieldHint>
            </div>
            <div>
              <Label htmlFor="inv-fee">Published plan</Label>
              <Select id="inv-fee" value={feeId} onChange={(e) => setFeeId(e.target.value)} required>
                <option value="">Select a published plan</option>
                {publishedFees.map((fee) => (
                  <option key={fee.id} value={fee.id}>
                    {fee.name} ({formatMoney(fee.currency, fee.amount)})
                  </option>
                ))}
              </Select>
              {publishedFees.length === 0 ? <FieldHint>Publish a pricing plan first.</FieldHint> : null}
            </div>
            {issuedLink && (
              <div className="rounded-lg border border-border bg-hover/40 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">Checkout path</p>
                <p className="mt-1 break-all font-mono text-xs">{issuedLink}</p>
                <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void copyLink()}>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button type="submit" disabled={createMutation.isPending || !feeId}>
                {createMutation.isPending ? 'Issuing…' : 'Issue invoice'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
