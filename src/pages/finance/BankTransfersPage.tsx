import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney, formatStatus } from '@/lib/format';
import { FieldHint, FilterChip, moneyTone, SectionCard } from './finance-ui';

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
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [pending, setPending] = useState<Submission | null>(null);
  const [action, setAction] = useState<'approve' | 'reject'>('approve');

  const query = useQuery({
    queryKey: ['finance-bank-transfers'],
    queryFn: () => apiRequest<{ submissions: Submission[] }>('/admin/finance/bank-transfers'),
  });

  const reviewMutation = useMutation({
    mutationFn: (next: 'approve' | 'reject') =>
      apiRequest(`/admin/finance/bank-transfers/${pending!.id}/${next}`, { method: 'POST', body: { notes } }),
    onSuccess: (_data, next) => {
      toast({
        tone: next === 'approve' ? 'success' : 'info',
        title: next === 'approve' ? 'Funds confirmed' : 'Submission rejected',
      });
      setPending(null);
      setNotes('');
      void queryClient.invalidateQueries({ queryKey: ['finance-bank-transfers'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Review failed' }),
  });

  const rows = query.data?.submissions ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.review_status !== status) return false;
      if (!term) return true;
      return [row.attempt_reference, row.invoice_number, row.enterprise_name, row.sender_account_name, row.sending_bank]
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, status]);

  function openReview(row: Submission, next: 'approve' | 'reject') {
    setPending(row);
    setAction(next);
    setNotes('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bank transfers"
        description="Confirming funds records that money was received. An uploaded receipt alone does not mark an invoice paid."
      />
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Search sender, invoice or enterprise" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        {['', 'awaiting_verification', 'under_review', 'approved', 'rejected'].map((value) => (
          <FilterChip key={value || 'all'} active={status === value} onClick={() => setStatus(value)}>
            {value ? formatStatus(value) : 'All statuses'}
          </FilterChip>
        ))}
      </div>
      {filtered.length === 0 ? (
        <SectionCard>
          <EmptyState icon={Landmark} title="No SWIFT submissions" description="Proof of payment uploaded from checkout appears here for finance review." />
        </SectionCard>
      ) : (
        <SectionCard className="overflow-hidden p-0">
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
              {filtered.map((row) => {
                const open = row.review_status !== 'approved' && row.review_status !== 'rejected';
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <p className="font-medium">{row.attempt_reference}</p>
                      <p className="text-xs text-fg-secondary">
                        {row.invoice_number} · {row.enterprise_name}
                      </p>
                    </TableCell>
                    <TableCell>
                      {row.sender_account_name}
                      <p className="text-xs text-fg-secondary">
                        {row.sending_bank}, {row.sending_country}
                      </p>
                    </TableCell>
                    <TableCell className="tabular">{formatMoney(row.declared_currency, row.declared_amount)}</TableCell>
                    <TableCell>
                      <Badge tone={moneyTone(row.review_status)}>{formatStatus(row.review_status)}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {open && hasPermission('bank_transfers.approve') && (
                        <Button size="sm" className="mr-2" onClick={() => openReview(row, 'approve')}>
                          Review
                        </Button>
                      )}
                      {open && hasPermission('bank_transfers.reject') && !hasPermission('bank_transfers.approve') && (
                        <Button size="sm" variant="danger" onClick={() => openReview(row, 'reject')}>
                          Reject
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </SectionCard>
      )}

      <Dialog open={pending !== null} onOpenChange={(next) => !next && setPending(null)}>
        <DialogContent title={action === 'approve' ? 'Confirm funds received' : 'Reject this transfer'} className="max-w-lg">
          {pending && (
            <div className="space-y-4">
              <dl className="grid gap-3 rounded-lg border border-border bg-hover/30 p-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] uppercase text-muted">Enterprise</dt>
                  <dd className="mt-0.5 font-medium">{pending.enterprise_name}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase text-muted">Invoice</dt>
                  <dd className="mt-0.5 font-medium">{pending.invoice_number}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase text-muted">Sender</dt>
                  <dd className="mt-0.5">{pending.sender_account_name}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase text-muted">Declared</dt>
                  <dd className="mt-0.5 tabular">{formatMoney(pending.declared_currency, pending.declared_amount)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] uppercase text-muted">Bank</dt>
                  <dd className="mt-0.5">
                    {pending.sending_bank}, {pending.sending_country}
                  </dd>
                </div>
              </dl>
              <div>
                <Label htmlFor="review-notes">Review notes</Label>
                <Textarea
                  id="review-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder={
                    action === 'approve'
                      ? 'Bank statement reference and amount actually received'
                      : 'What is missing or why this proof is rejected'
                  }
                />
                <FieldHint>
                  {action === 'approve'
                    ? 'Only confirm after checking the actual bank records. Matching amounts mark the invoice paid.'
                    : 'The applicant stays unpaid until a valid proof is approved.'}
                </FieldHint>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {hasPermission('bank_transfers.reject') && (
                  <Button
                    type="button"
                    variant="danger"
                    disabled={reviewMutation.isPending}
                    onClick={() => {
                      setAction('reject');
                      reviewMutation.mutate('reject');
                    }}
                  >
                    Reject
                  </Button>
                )}
                {hasPermission('bank_transfers.approve') && (
                  <Button
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={() => {
                      setAction('approve');
                      reviewMutation.mutate('approve');
                    }}
                  >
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
