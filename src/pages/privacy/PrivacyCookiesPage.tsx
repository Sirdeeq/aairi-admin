import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/services/api/client';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/shared/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { toast } from '@/stores/toastStore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface PrivacyPayload {
  settings: {
    bannerTitle: string;
    bannerBody: string;
    privacyUrl: string;
    cookieUrl: string;
    retentionDays: number;
  };
  consents: {
    total: number;
    acceptedAll: number;
    declined: number;
    custom: number;
    acceptRate: number;
    analyticsOn: number;
    recent: Array<{ choice: string; analytics: number; functional: number; marketing: number; updated_at: string }>;
  };
}

export function PrivacyCookiesPage() {
  const canAairi = useAuthStore((s) => s.hasPermission('analytics.property.aairi'));
  const canAcl = useAuthStore((s) => s.hasPermission('analytics.property.acl'));
  const canManage = useAuthStore((s) => s.hasPermission('privacy.manage'));
  const [property, setProperty] = useState(canAairi ? 'aairi' : 'acl');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['privacy', property],
    queryFn: () => apiRequest<PrivacyPayload>(`/admin/analytics/privacy?property=${property}`),
  });
  const [form, setForm] = useState({
    bannerTitle: '',
    bannerBody: '',
    privacyUrl: '/privacy',
    cookieUrl: '/privacy',
    retentionDays: 365,
  });

  useEffect(() => {
    const settings = query.data?.settings;
    if (!settings) return;
    setForm({
      bannerTitle: settings.bannerTitle,
      bannerBody: settings.bannerBody,
      privacyUrl: settings.privacyUrl,
      cookieUrl: settings.cookieUrl,
      retentionDays: settings.retentionDays,
    });
  }, [query.data]);

  const save = useMutation({
    mutationFn: () => apiRequest('/admin/analytics/privacy', { method: 'PATCH', body: { property, ...form } }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Cookie banner settings saved' });
      void queryClient.invalidateQueries({ queryKey: ['privacy', property] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Save failed' }),
  });

  const consents = query.data?.consents;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Privacy & cookie management"
        description="Consent records and banner copy are stored per website. Analytics tracking only starts after a visitor accepts analytics cookies."
      />
      <Select value={property} onChange={(e) => setProperty(e.target.value)} className="w-48">
        {canAairi ? <option value="aairi">AAIRI</option> : null}
        {canAcl ? <option value="acl">ACL</option> : null}
      </Select>

      <div className="grid gap-3 sm:grid-cols-4">
        <Card>
          <p className="text-xs uppercase text-fg-secondary">Accepted all</p>
          <p className="text-2xl font-semibold">{consents?.acceptedAll ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-fg-secondary">Declined optional</p>
          <p className="text-2xl font-semibold">{consents?.declined ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-fg-secondary">Custom</p>
          <p className="text-2xl font-semibold">{consents?.custom ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-fg-secondary">Accept rate</p>
          <p className="text-2xl font-semibold">{consents?.acceptRate ?? 0}%</p>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-base font-semibold">Banner configuration</h2>
        <div className="mt-4 grid gap-3">
          <div>
            <Label>Title</Label>
            <Input value={form.bannerTitle} onChange={(e) => setForm({ ...form, bannerTitle: e.target.value })} disabled={!canManage} />
          </div>
          <div>
            <Label>Body</Label>
            <Textarea rows={4} value={form.bannerBody} onChange={(e) => setForm({ ...form, bannerBody: e.target.value })} disabled={!canManage} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Privacy policy URL</Label>
              <Input value={form.privacyUrl} onChange={(e) => setForm({ ...form, privacyUrl: e.target.value })} disabled={!canManage} />
            </div>
            <div>
              <Label>Cookie policy URL</Label>
              <Input value={form.cookieUrl} onChange={(e) => setForm({ ...form, cookieUrl: e.target.value })} disabled={!canManage} />
            </div>
            <div>
              <Label>Retention (days)</Label>
              <Input type="number" min={30} value={form.retentionDays} onChange={(e) => setForm({ ...form, retentionDays: Number(e.target.value) })} disabled={!canManage} />
            </div>
          </div>
          {canManage ? (
            <div>
              <Button onClick={() => save.mutate()} disabled={save.isPending}>
                {save.isPending ? 'Saving…' : 'Save banner'}
              </Button>
            </div>
          ) : null}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-base font-semibold">Recent consent records</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Choice</TableHead>
              <TableHead>Analytics</TableHead>
              <TableHead>Functional</TableHead>
              <TableHead>Marketing</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(consents?.recent || []).map((row, index) => (
              <TableRow key={`${row.updated_at}-${index}`}>
                <TableCell className="capitalize">{row.choice}</TableCell>
                <TableCell>{row.analytics ? 'On' : 'Off'}</TableCell>
                <TableCell>{row.functional ? 'On' : 'Off'}</TableCell>
                <TableCell>{row.marketing ? 'On' : 'Off'}</TableCell>
                <TableCell>{new Date(row.updated_at).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
