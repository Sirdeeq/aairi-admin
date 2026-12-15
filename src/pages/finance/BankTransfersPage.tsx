import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/shared/data-table';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney, formatStatus } from '@/lib/format';
import { FieldHint, moneyTone } from './finance-ui';
import { useAdminTable } from '@/hooks/useAdminTable';

interface Submission {
  id: number;
  attempt_reference: string;
  invoice_number: string;
  enterprise_name: string;
  sender_account_name: string;
  sending_bank: string;
  sending_country: string;
  declared_amount: number | string;
  declared_currency: string;
  review_status: string;
}

export function BankTransfersPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [pending, setPending] = useState<Submission | null>(null);
  const [action, setAction] = useState<'approve' | 'reject'>('approve');
  const table = useAdminTable<Submission>({
    queryKey: 'finance-bank-transfers',
    path: '/admin/finance/bank-transfers',
    filters: { status },
    wrapItems: (data) => ((data as { submissions?: Submission[]; items?: Submission[] } | undefined)?.submissions ||
      (data as { items?: Submission[] } | undefined)?.items ||
      []) as Submission[],
  });

  const reviewMutation = useMutation({
    mutationFn: (next: 'approve' | 'reject') =>
      apiRequest(`/admin/finance/bank-transfers/${pending!.id}/${next}`, { method: 'POST', body: { notes } }),
    onSuccess: (_data, next) => {
      toast({ tone: next === 'approve' ? 'success' : 'info', title: next === 'approve' ? 'Transfer verified' : 'Transfer rejected' });
      setPending(null);
      void queryClient.invalidateQueries({ queryKey: ['finance-bank-transfers'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Review failed' }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bank transfers"
        description="Confirming funds records that money was received. An uploaded receipt alone does not mark an invoice paid. Bulk verification is not available."
      />
      <DataTable
        columns={[
          {
            id: 'attempt_reference',
            header: 'Submission',
            cell: (row) => (
              <div>
                <p className="font-medium">{row.attempt_reference}</p>
                <p className="text-xs text-fg-secondary">
                  {row.invoice_number} · {row.enterprise_name}
                </p>
              </div>
            ),
          },
          {
            id: 'sender_account_name',
            header: 'Sender',
            cell: (row) => (
              <div>
                {row.sender_account_name}
                <p className="text-xs text-fg-secondary">
                  {row.sending_bank}, {row.sending_country}
                </p>
              </div>
            ),
          },
          { id: 'declared_amount', header: 'Declared', sortable: true, cell: (row) => formatMoney(row.declared_currency, row.declared_amount) },
          {
            id: 'review_status',
            header: 'Status',
            sortable: true,
            cell: (row) => <Badge tone={moneyTone(row.review_status)}>{formatStatus(row.review_status)}</Badge>,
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
        searchPlaceholder="Search sender, invoice or enterprise"
        loading={table.query.isLoading}
        error={table.query.isError}
        onRetry={() => void table.query.refetch()}
        emptyIcon={Landmark}
        emptyTitle="No SWIFT submissions match"
        emptyDescription="Proof of payment uploaded from checkout appears here for finance review."
        filters={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-52">
            <option value="">All statuses</option>
            {['awaiting_verification', 'under_review', 'approved', 'rejected'].map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </Select>
        }
        actions={[
          {
            label: 'Review / verify',
            disabled: (row) =>
              row.review_status === 'approved' ||
              row.review_status === 'rejected' ||
              !hasPermission('bank_transfers.approve'),
            onSelect: (row) => {
              setPending(row);
              setAction('approve');
              setNotes('');
            },
          },
          {
            label: 'Reject',
            danger: true,
            disabled: (row) =>
              row.review_status === 'approved' ||
              row.review_status === 'rejected' ||
              !hasPermission('bank_transfers.reject'),
            onSelect: (row) => {
              setPending(row);
              setAction('reject');
              setNotes('');
            },
          },
        ]}
      />

      <Dialog open={pending !== null} onOpenChange={(next) => !next && setPending(null)}>
        <DialogContent title={action === 'approve' ? 'Confirm funds received' : 'Reject this transfer'} className="max-w-lg">
          {pending && (
            <div className="space-y-4">
              <p className="text-sm">
                {pending.enterprise_name} · {pending.invoice_number} · {formatMoney(pending.declared_currency, pending.declared_amount)}
              </p>
              <div>
                <Label htmlFor="review-notes">Review notes</Label>
                <Textarea id="review-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
                <FieldHint>
                  {action === 'approve'
                    ? 'Only confirm after checking the actual bank records. Matching amounts mark the invoice paid.'
                    : 'The applicant stays unpaid until a valid proof is approved.'}
                </FieldHint>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {hasPermission('bank_transfers.reject') && (
                  <Button type="button" variant="danger" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate('reject')}>
                    Reject
                  </Button>
                )}
                {hasPermission('bank_transfers.approve') && (
                  <Button type="button" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate('approve')}>
                    Confirm funds
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
