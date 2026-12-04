import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney } from '@/lib/format';

interface Fee {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  features: string[];
  currency: string;
  amount: number | string;
  is_published: boolean | number;
  is_recommended: boolean | number;
  display_order: number;
}

function parseFeatureLines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function FeesPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [slug, setSlug] = useState('founder-access');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [features, setFeatures] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [amount, setAmount] = useState('');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [isRecommended, setIsRecommended] = useState(false);

  const feesQuery = useQuery({
    queryKey: ['finance-fees'],
    queryFn: () => apiRequest<{ fees: Fee[] }>('/admin/finance/fees'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/admin/finance/fees', {
        method: 'POST',
        body: {
          slug,
          name,
          description,
          features: parseFeatureLines(features),
          currency,
          amount: Number(amount),
          displayOrder: Number(displayOrder) || 0,
          isRecommended,
          isActive: true,
        },
      }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Plan draft created' });
      void queryClient.invalidateQueries({ queryKey: ['finance-fees'] });
      setName('');
      setDescription('');
      setFeatures('');
      setAmount('');
      setIsRecommended(false);
    },
  });

  const publishMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/admin/finance/fees/${id}/publish`, { method: 'POST' }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Plan published' });
      void queryClient.invalidateQueries({ queryKey: ['finance-fees'] });
    },
  });

  const recommendMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/admin/finance/fees/${id}/recommend`, { method: 'POST' }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Recommended plan updated' });
      void queryClient.invalidateQueries({ queryKey: ['finance-fees'] });
    },
  });

  const fees = feesQuery.data?.fees ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Pricing plans"
        description="Add the three programme plans here. Only published plans appear on the public site. Mark exactly one as recommended."
      />
      {hasPermission('fees.manage') && (
        <Card>
          <form
            className="grid gap-3 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate();
            }}
          >
            <div>
              <Label>Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} required />
            </div>
            <div>
              <Label>Plan name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Growth" />
            </div>
            <div>
              <Label>Currency</Label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} required />
            </div>
            <div>
              <Label>Amount</Label>
              <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div>
              <Label>Display order</Label>
              <Input type="number" min="0" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
            </div>
            <div className="flex items-end justify-between rounded-md border border-border px-3 py-2">
              <Label className="m-0">Recommended plan</Label>
              <Switch checked={isRecommended} onCheckedChange={(value) => setIsRecommended(value === true)} />
            </div>
            <div className="md:col-span-2">
              <Label>Short description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>Features (one per line)</Label>
              <Textarea rows={5} value={features} onChange={(e) => setFeatures(e.target.value)} placeholder={'Eight-week bootcamp access\nPitch clinic\nInvestor forum eligibility'} />
            </div>
            <div>
              <Button type="submit" disabled={createMutation.isPending}>
                Create plan draft
              </Button>
            </div>
          </form>
          {createMutation.isError && <p className="mt-2 text-sm text-error">{createMutation.error.message}</p>}
        </Card>
      )}
      <Card className="p-0">
        {fees.length === 0 ? (
          <EmptyState icon={Banknote} title="No plans yet" description="Create three plans, publish them, and mark one as recommended." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {fees.map((fee) => (
                <TableRow key={fee.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{fee.name}</span>
                      {fee.is_recommended ? <Badge tone="brand">Recommended</Badge> : null}
                    </div>
                    <div className="text-xs text-fg-secondary">{fee.slug}</div>
                  </TableCell>
                  <TableCell className="tabular">{formatMoney(fee.currency, fee.amount)}</TableCell>
                  <TableCell>
                    <Badge tone={fee.is_published ? 'success' : 'warning'}>{fee.is_published ? 'Published' : 'Draft'}</Badge>
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    {hasPermission('fees.manage') && !fee.is_recommended && (
                      <Button size="sm" variant="ghost" onClick={() => recommendMutation.mutate(fee.id)}>
                        Set recommended
                      </Button>
                    )}
                    {hasPermission('fees.publish') && !fee.is_published && (
                      <Button size="sm" variant="outline" onClick={() => publishMutation.mutate(fee.id)}>
                        Publish
                      </Button>
                    )}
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
