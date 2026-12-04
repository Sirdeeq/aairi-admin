import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/feedback/empty-state';
import { toast } from '@/stores/toastStore';

interface AdminListUser {
  id: number;
  email: string;
  fullName: string;
  status: string;
  roles: string[];
}

interface Role {
  slug: string;
  name: string;
}

export function UsersPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [roleSlug, setRoleSlug] = useState('programme_admin');
  const [inviteToken, setInviteToken] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiRequest<{ users: AdminListUser[] }>('/admin/users'),
  });
  const rolesQuery = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => apiRequest<{ roles: Role[] }>('/admin/roles'),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ activationToken?: string }>('/admin/users/invite', {
        method: 'POST',
        body: { email, fullName, roleSlugs: [roleSlug] },
      }),
    onSuccess: (result) => {
      setInviteToken(result.activationToken ?? null);
      setEmail('');
      setFullName('');
      toast({ tone: 'success', title: 'Invitation created' });
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const users = usersQuery.data?.users ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Administrators"
        description="Invite-only. Email delivery is not enabled yet; development invites return an activation token."
      />
      <Card>
        <form
          className="grid gap-3 md:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault();
            inviteMutation.mutate();
          }}
        >
          <div>
            <Label>Full name</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <Label>Role</Label>
            <Select value={roleSlug} onChange={(e) => setRoleSlug(e.target.value)}>
              {(rolesQuery.data?.roles ?? []).map((role) => (
                <option key={role.slug} value={role.slug}>
                  {role.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={inviteMutation.isPending}>
              Invite
            </Button>
          </div>
        </form>
        {inviteToken && (
          <p className="mt-3 break-all text-xs text-warning">Activation link: /activate?token={inviteToken}</p>
        )}
        {inviteMutation.isError && <p className="mt-2 text-sm text-error">{inviteMutation.error.message}</p>}
      </Card>
      <Card className="p-0">
        {users.length === 0 ? (
          <EmptyState icon={Users} title="No administrators listed" description="Invite a colleague to create the first additional account." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Roles</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar name={user.fullName} />
                      {user.fullName}
                    </div>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge tone={user.status === 'active' ? 'success' : 'warning'}>{user.status}</Badge>
                  </TableCell>
                  <TableCell className="text-fg-secondary">{user.roles.join(', ')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
