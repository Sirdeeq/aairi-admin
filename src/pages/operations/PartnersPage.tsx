import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Eye, EyeOff, Handshake, Plus } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/feedback/empty-state';
import { toast } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  'Government institutions',
  'Academic and research institutions',
  'International networks',
  'Technical collaborators',
  'Media partners',
  'Country stakeholders',
] as const;

const STATUSES = ['Confirmed', 'Proposed', 'Tentative', 'Pending endorsement'] as const;

interface Partner {
  id: number;
  slug: string;
  name: string;
  role: string;
  category: string;
  description: string;
  website: string | null;
  logoPath: string | null;
  photoPath: string | null;
  status: string;
  isHidden: boolean;
  showInDirectory: boolean;
  featuredOnAbout: boolean;
  sortOrder: number;
  profile: {
    summary?: string;
    address?: string;
    phone?: string;
    training?: string;
    consulting?: string;
    success?: string;
    skills?: string;
    awards?: string;
    education?: string;
  } | null;
}

const emptyForm = {
  slug: '',
  name: '',
  role: '',
  category: 'International networks',
  description: '',
  website: '',
  logoPath: '',
  photoPath: '',
  status: 'Confirmed',
  isHidden: false,
  showInDirectory: true,
  featuredOnAbout: false,
  summary: '',
  address: '',
  phone: '',
  training: '',
  consulting: '',
  success: '',
  skills: '',
  awards: '',
  education: '',
};

function toPayload(form: typeof emptyForm) {
  return {
    slug: form.slug,
    name: form.name,
    role: form.role,
    category: form.category,
    description: form.description,
    website: form.website,
    logoPath: form.logoPath || null,
    photoPath: form.photoPath || null,
    status: form.status,
    isHidden: form.isHidden,
    showInDirectory: form.showInDirectory,
    featuredOnAbout: form.featuredOnAbout,
    profile: {
      summary: form.summary,
      address: form.address,
      phone: form.phone,
      training: form.training,
      consulting: form.consulting,
      success: form.success,
      skills: form.skills,
      awards: form.awards,
      education: form.education,
    },
  };
}

export function PartnersPage() {
  const queryClient = useQueryClient();
  const canManage = useAuthStore((state) => state.hasPermission('partners.manage'));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partner | null>(null);
  const [form, setForm] = useState(emptyForm);

  const query = useQuery({
    queryKey: ['admin-partners'],
    queryFn: () => apiRequest<{ items: Partner[] }>('/admin/partners'),
  });
  const items = useMemo(() => query.data?.items ?? [], [query.data]);

  function startCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function startEdit(item: Partner) {
    setEditing(item);
    setForm({
      slug: item.slug,
      name: item.name,
      role: item.role,
      category: item.category,
      description: item.description,
      website: item.website || '',
      logoPath: item.logoPath || '',
      photoPath: item.photoPath || '',
      status: item.status,
      isHidden: item.isHidden,
      showInDirectory: item.showInDirectory,
      featuredOnAbout: item.featuredOnAbout,
      summary: item.profile?.summary || '',
      address: item.profile?.address || '',
      phone: item.profile?.phone || '',
      training: item.profile?.training || '',
      consulting: item.profile?.consulting || '',
      success: item.profile?.success || '',
      skills: item.profile?.skills || '',
      awards: item.profile?.awards || '',
      education: item.profile?.education || '',
    });
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: () =>
      editing
        ? apiRequest(`/admin/partners/${editing.id}`, { method: 'PATCH', body: toPayload(form) })
        : apiRequest('/admin/partners', { method: 'POST', body: toPayload(form) }),
    onSuccess: () => {
      toast({ tone: 'success', title: editing ? 'Partner updated' : 'Partner added' });
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Save failed' }),
  });

  const hide = useMutation({
    mutationFn: ({ id, hidden }: { id: number; hidden: boolean }) =>
      apiRequest(`/admin/partners/${id}/hide`, { method: 'POST', body: { hidden } }),
    onSuccess: (_data, vars) => {
      toast({ tone: 'success', title: vars.hidden ? 'Partner hidden from the website' : 'Partner visible on the website' });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Update failed' }),
  });

  const reorder = useMutation({
    mutationFn: (orderedIds: number[]) =>
      apiRequest('/admin/partners/reorder', { method: 'PATCH', body: { orderedIds } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Reorder failed' }),
  });

  function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= items.length) return;
    const ordered = items.map((item) => item.id);
    const [moved] = ordered.splice(index, 1);
    ordered.splice(next, 0, moved);
    reorder.mutate(ordered);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Partners"
        description="Add, edit, reorder, and hide partners. Hidden partners stay in admin but do not appear on the public website. Order and About/directory flags apply as soon as you save."
        actions={
          canManage ? (
            <Button onClick={startCreate}>
              <Plus className="h-4 w-4" />
              Add partner
            </Button>
          ) : null
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={Handshake} title="No partners yet" description="Add the first partner profile. It will appear on the website after you save and leave it visible." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Order</TableHead>
              <TableHead>Partner</TableHead>
              <TableHead>Placement</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item, index) => (
              <TableRow key={item.id} className={cn(item.isHidden && 'opacity-60')}>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={!canManage || index === 0 || reorder.isPending}
                      onClick={() => move(index, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={!canManage || index === items.length - 1 || reorder.isPending}
                      onClick={() => move(index, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-fg-secondary">{item.role}</p>
                  <p className="text-[11px] text-muted">{item.category}</p>
                </TableCell>
                <TableCell className="space-x-1">
                  {item.featuredOnAbout ? <Badge tone="brand">About</Badge> : null}
                  {item.showInDirectory ? <Badge tone="info">Directory</Badge> : null}
                  {item.isHidden ? <Badge tone="warning">Hidden</Badge> : <Badge tone="success">Visible</Badge>}
                </TableCell>
                <TableCell>{item.status}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {canManage ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => startEdit(item)}>
                        Edit
                      </Button>
                    ) : null}
                    {canManage ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => hide.mutate({ id: item.id, hidden: !item.isHidden })}
                      >
                        {item.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        {item.isHidden ? 'Show' : 'Hide'}
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? `Edit ${editing.name}` : 'Add partner'} className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="partner-name">Name</Label>
                <Input id="partner-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <Label htmlFor="partner-slug">Slug</Label>
                <Input id="partner-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto from name" />
              </div>
              <div>
                <Label htmlFor="partner-status">Status</Label>
                <Select id="partner-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="partner-role">Role / headline</Label>
                <Input id="partner-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required />
              </div>
              <div>
                <Label htmlFor="partner-category">Category</Label>
                <Select id="partner-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="partner-website">Website</Label>
                <Input id="partner-website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="partner-logo">Logo path</Label>
                <Input id="partner-logo" value={form.logoPath} onChange={(e) => setForm({ ...form, logoPath: e.target.value })} placeholder="/branding/partners/name.png" />
              </div>
              <div>
                <Label htmlFor="partner-photo">Photo path</Label>
                <Input id="partner-photo" value={form.photoPath} onChange={(e) => setForm({ ...form, photoPath: e.target.value })} placeholder="/images/leadership/name.jpg" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="partner-description">Short description</Label>
                <Textarea id="partner-description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              </div>
            </div>

            <div className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={!form.isHidden} onCheckedChange={(checked) => setForm({ ...form, isHidden: !checked })} />
                Visible on website
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.featuredOnAbout} onCheckedChange={(checked) => setForm({ ...form, featuredOnAbout: checked })} />
                About profiles
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.showInDirectory} onCheckedChange={(checked) => setForm({ ...form, showInDirectory: checked })} />
                Logo directory
              </label>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Profile details</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="partner-summary">Summary</Label>
                <Textarea id="partner-summary" rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="partner-phone">Phone</Label>
                <Input id="partner-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="partner-address">Address</Label>
                <Input id="partner-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="partner-training">Training</Label>
                <Textarea id="partner-training" rows={2} value={form.training} onChange={(e) => setForm({ ...form, training: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="partner-consulting">Consulting</Label>
                <Textarea id="partner-consulting" rows={2} value={form.consulting} onChange={(e) => setForm({ ...form, consulting: e.target.value })} />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
