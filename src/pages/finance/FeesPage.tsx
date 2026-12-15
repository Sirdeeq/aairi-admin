import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Plus, Sparkles } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { FieldHint, SectionCard } from './finance-ui';

interface Fee {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  features: string[];
  currency: string;
  amount: number | string;
  is_published: boolean | number;
  is_active?: boolean | number;
  is_recommended: boolean | number;
  display_order: number;
  starts_on?: string | null;
  ends_on?: string | null;
}

function parseFeatureLines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const emptyForm = {
  slug: '',
  name: '',
  description: '',
  features: '',
  currency: 'USD',
  amount: '',
  displayOrder: '1',
  startsOn: '',
  endsOn: '',
  isRecommended: false,
};

export function FeesPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canManage = hasPermission('fees.manage');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Fee | null>(null);
  const [form, setForm] = useState(emptyForm);

  const feesQuery = useQuery({
    queryKey: ['finance-fees'],
    queryFn: () => apiRequest<{ fees: Fee[] }>('/admin/finance/fees'),
  });

  function startCreate() {
    setEditing(null);
    setForm({ ...emptyForm, displayOrder: String((feesQuery.data?.fees.length || 0) + 1) });
    setOpen(true);
  }

  function startEdit(fee: Fee) {
    setEditing(fee);
    setForm({
      slug: fee.slug,
      name: fee.name,
      description: fee.description || '',
      features: (fee.features || []).join('\n'),
      currency: fee.currency,
      amount: String(fee.amount),
      displayOrder: String(fee.display_order ?? 0),
      startsOn: String(fee.starts_on || '').slice(0, 10),
      endsOn: String(fee.ends_on || '').slice(0, 10),
      isRecommended: Boolean(fee.is_recommended),
    });
    setOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        slug: form.slug || slugify(form.name),
        name: form.name,
        description: form.description,
        features: parseFeatureLines(form.features),
        currency: form.currency,
        amount: Number(form.amount),
        displayOrder: Number(form.displayOrder) || 0,
        startsOn: form.startsOn || null,
        endsOn: form.endsOn || null,
        isRecommended: form.isRecommended,
        isActive: true,
      };
      return editing
        ? apiRequest(`/admin/finance/fees/${editing.id}`, { method: 'PATCH', body })
        : apiRequest('/admin/finance/fees', { method: 'POST', body });
    },
    onSuccess: () => {
      toast({ tone: 'success', title: editing ? 'Plan updated' : 'Plan draft created' });
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['finance-fees'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Could not save plan' }),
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
    <div className="space-y-6">
      <PageHeader
        title="Call for Applications fees"
        description="Three date windows, one live fee. Applicants do not pick a plan — payment uses the window that contains today. Edit amounts and dates here."
        actions={
          canManage ? (
            <Button type="button" onClick={startCreate}>
              <Plus className="h-4 w-4" />
              New plan
            </Button>
          ) : null
        }
      />

      {fees.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={Banknote}
            title="No plans yet"
            description="Create Early Bird, Minders, and Regular windows with start and end dates."
            action={
              canManage ? (
                <Button type="button" onClick={startCreate}>
                  <Plus className="h-4 w-4" />
                  New plan
                </Button>
              ) : null
            }
          />
        </SectionCard>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {fees.map((fee) => {
            const recommended = Boolean(fee.is_recommended);
            const inactive = fee.is_active === false || fee.is_active === 0;
            return (
              <article
                key={fee.id}
                className={cn(
                  'flex flex-col rounded-xl border bg-surface p-5',
                  recommended ? 'border-primary shadow-[var(--shadow-sm)]' : 'border-border',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold">{fee.name}</p>
                    <p className="text-xs text-muted">{fee.slug}</p>
                  </div>
                  {recommended ? (
                    <Badge tone="brand" className="inline-flex items-center gap-1 normal-case">
                      <Sparkles className="h-3 w-3" />
                      Recommended
                    </Badge>
                  ) : (
                    <Badge tone={inactive ? 'neutral' : fee.is_published ? 'success' : 'warning'}>
                      {inactive ? 'Inactive' : fee.is_published ? 'Published' : 'Draft'}
                    </Badge>
                  )}
                </div>
                <p className="mt-4 font-display text-3xl font-semibold tabular">{formatMoney(fee.currency, fee.amount)}</p>
                {fee.starts_on && fee.ends_on ? (
                  <p className="mt-1 text-sm text-primary">
                    {String(fee.starts_on).slice(0, 10)} → {String(fee.ends_on).slice(0, 10)}
                  </p>
                ) : null}
                {fee.description ? <p className="mt-2 text-sm text-fg-secondary">{fee.description}</p> : null}
                <ul className="mt-4 flex-1 space-y-1.5 text-sm text-fg-secondary">
                  {(fee.features || []).map((feature) => (
                    <li key={feature} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  {canManage && (
                    <Button size="sm" variant="outline" onClick={() => startEdit(fee)}>
                      Edit
                    </Button>
                  )}
                  {canManage && !recommended && (
                    <Button size="sm" variant="ghost" onClick={() => recommendMutation.mutate(fee.id)}>
                      Set recommended
                    </Button>
                  )}
                  {hasPermission('fees.publish') && !fee.is_published && (
                    <Button size="sm" onClick={() => publishMutation.mutate(fee.id)}>
                      Publish
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? `Edit ${editing.name}` : 'New pricing plan'} className="max-h-[90vh] max-w-xl overflow-y-auto">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              saveMutation.mutate();
            }}
          >
            <div>
              <Label htmlFor="plan-name">Plan name</Label>
              <Input
                id="plan-name"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    name,
                    slug: editing ? prev.slug : slugify(name),
                  }));
                }}
                placeholder="Growth"
                required
              />
              <FieldHint>Shown as the live Call for Applications fee when this window is open.</FieldHint>
            </div>
            <div>
              <Label htmlFor="plan-slug">URL slug</Label>
              <Input
                id="plan-slug"
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                required
                disabled={Boolean(editing)}
              />
              <FieldHint>Used in applications. Leave as generated unless you need a specific key.</FieldHint>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="plan-currency">Currency</Label>
                <Select
                  id="plan-currency"
                  value={form.currency}
                  onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
                >
                  {['USD', 'NGN', 'GBP', 'EUR', 'ZAR', 'BWP', 'CAD'].map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="plan-amount">Amount</Label>
                <Input
                  id="plan-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="plan-order">Display order</Label>
                <Input
                  id="plan-order"
                  type="number"
                  min="0"
                  value={form.displayOrder}
                  onChange={(e) => setForm((prev) => ({ ...prev, displayOrder: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="plan-starts">Window starts</Label>
                <Input
                  id="plan-starts"
                  type="date"
                  value={form.startsOn}
                  onChange={(e) => setForm((prev) => ({ ...prev, startsOn: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="plan-ends">Window ends</Label>
                <Input
                  id="plan-ends"
                  type="date"
                  value={form.endsOn}
                  onChange={(e) => setForm((prev) => ({ ...prev, endsOn: e.target.value }))}
                  required
                />
              </div>
            </div>
            <p className="text-[11px] text-muted">
              Inclusive calendar dates (Africa/Lagos). If two windows overlap, the later start date is used.
            </p>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <div>
                <p className="text-sm font-medium">Recommended</p>
                <p className="text-[11px] text-muted">Highlighted on the public site. Only one plan should be recommended.</p>
              </div>
              <Switch
                checked={form.isRecommended}
                onCheckedChange={(value) => setForm((prev) => ({ ...prev, isRecommended: value === true }))}
              />
            </div>
            <div>
              <Label htmlFor="plan-desc">Short description</Label>
              <Input
                id="plan-desc"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="For growing agribusinesses preparing to raise capital"
              />
            </div>
            <div>
              <Label htmlFor="plan-features">Features</Label>
              <Textarea
                id="plan-features"
                rows={6}
                value={form.features}
                onChange={(e) => setForm((prev) => ({ ...prev, features: e.target.value }))}
                placeholder={'Eight-week bootcamp access\nPitch clinic\nInvestor forum eligibility'}
              />
              <FieldHint>One benefit per line. These appear as bullets on the public pricing card.</FieldHint>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create draft'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
