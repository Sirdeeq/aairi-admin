import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, FileText, Plus } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney, formatStatus } from '@/lib/format';
import { FieldHint, moneyTone } from './finance-ui';
import { useAdminTable } from '@/hooks/useAdminTable';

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
  const [status, setStatus] = useState('');
  const invoicesTable = useAdminTable<Invoice>({
    queryKey: 'finance-invoices',
    path: '/admin/finance/invoices',
    filters: { status },
    wrapItems: (data) => ((data as { invoices?: Invoice[]; items?: Invoice[] } | undefined)?.invoices ||
      (data as { items?: Invoice[] } | undefined)?.items ||
      []) as Invoice[],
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

  const publishedFees = (feesQuery.data?.fees || []).filter((fee) => fee.is_published);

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

      <DataTable
        columns={[
          { id: 'invoice_number', header: 'Invoice', sortable: true, cell: (row) => <span className="font-medium">{row.invoice_number}</span> },
          {
            id: 'enterprise_name',
            header: 'Application',
            sortable: true,
            cell: (row) => (
              <div>
                {row.application_reference}
                <div className="text-xs text-fg-secondary">
                  {row.enterprise_name}
                  {row.fee_name ? ` · ${row.fee_name}` : ''}
                </div>
              </div>
            ),
          },
          { id: 'amount_due', header: 'Amount', sortable: true, cell: (row) => formatMoney(row.currency, row.amount_due) },
          {
            id: 'status',
            header: 'Status',
            sortable: true,
            cell: (row) => <Badge tone={moneyTone(row.status)}>{formatStatus(row.status)}</Badge>,
          },
        ]}
        rows={invoicesTable.items}
        rowId={(row) => row.id}
        total={invoicesTable.total}
        page={invoicesTable.page}
        pageSize={invoicesTable.pageSize}
        totalPages={invoicesTable.totalPages}
        onPageChange={invoicesTable.setPage}
        onPageSizeChange={invoicesTable.setPageSize}
        sortBy={invoicesTable.sortBy}
        sortOrder={invoicesTable.sortOrder}
        onSort={invoicesTable.toggleSort}
        search={invoicesTable.searchInput}
        onSearch={invoicesTable.setSearchInput}
        onClearSearch={invoicesTable.clearSearch}
        searchPlaceholder="Search invoice, application or enterprise"
        loading={invoicesTable.query.isLoading}
        error={invoicesTable.query.isError}
        onRetry={() => void invoicesTable.query.refetch()}
        emptyIcon={FileText}
        emptyTitle="No invoices match"
        emptyDescription="Issue an invoice against a published plan and an existing application."
        filters={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="">All statuses</option>
            {['unpaid', 'paid', 'overdue', 'cancelled'].map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </Select>
        }
      />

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
