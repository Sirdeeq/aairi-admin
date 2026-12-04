import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney, formatStatus } from '@/lib/format';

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
  const [notes, setNotes] = useState('');
  const [pending, setPending] = useState<{ id: number; action: 'approve' | 'reject' } | null>(null);

  const query = useQuery({
    queryKey: ['finance-bank-transfers'],
    queryFn: () => apiRequest<{ submissions: Submission[] }>('/admin/finance/bank-transfers'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'approve' | 'reject' }) =>
      apiRequest(`/admin/finance/bank-transfers/${id}/${action}`, { method: 'POST', body: { notes } }),
    onSuccess: (_data, variables) => {
      toast({
        tone: variables.action === 'approve' ? 'success' : 'info',
        title: variables.action === 'approve' ? 'Funds confirmed' : 'Submission rejected',
      });
      setPending(null);
      void queryClient.invalidateQueries({ queryKey: ['finance-bank-transfers'] });
    },
  });

  const rows = query.data?.submissions ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="International bank transfers"
        description="Confirming funds records that money was received against the invoice. An uploaded receipt alone does not mark an invoice paid."
      />
      <Card>
        <Label>Review notes</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Bank statement reference, amount received, or reason for rejection" />
      </Card>
      <Card className="p-0">
        {rows.length === 0 ? (
          <EmptyState icon={Landmark} title="No SWIFT submissions" description="Proof of payment uploaded from checkout appears here for finance review." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Submission</TableHead>
                <TableHead>Sender</TableHead>
                <TableHead>Declared</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const open = row.review_status !== 'approved' && row.review_status !== 'rejected';
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      {row.attempt_reference}
                      <div className="text-xs text-fg-secondary">
                        {row.invoice_number} · {row.enterprise_name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {row.sender_account_name}
                      <div className="text-xs text-fg-secondary">
                        {row.sending_bank}, {row.sending_country}
                      </div>
                    </TableCell>
                    <TableCell className="tabular">{formatMoney(row.declared_currency, row.declared_amount)}</TableCell>
                    <TableCell>
                      <Badge tone={row.review_status === 'approved' ? 'success' : row.review_status === 'rejected' ? 'error' : 'warning'}>
                        {formatStatus(row.review_status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="space-x-2 whitespace-nowrap">
                      {open && hasPermission('bank_transfers.approve') && (
                        <Button size="sm" onClick={() => setPending({ id: row.id, action: 'approve' })}>
                          Confirm funds
                        </Button>
                      )}
                      {open && hasPermission('bank_transfers.reject') && (
                        <Button size="sm" variant="danger" onClick={() => setPending({ id: row.id, action: 'reject' })}>
                          Reject
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={pending?.action === 'approve' ? 'Confirm funds received?' : 'Reject this transfer?'}
        description={
          pending?.action === 'approve'
            ? 'Only confirm after checking the actual bank records. This will mark the related invoice paid if the amount matches.'
            : 'The applicant will remain unpaid. Add a review note explaining what is missing.'
        }
        confirmLabel={pending?.action === 'approve' ? 'Confirm funds' : 'Reject'}
        danger={pending?.action === 'reject'}
        pending={reviewMutation.isPending}
        onConfirm={() => {
          if (pending) reviewMutation.mutate(pending);
        }}
      />
    </div>
  );
}
