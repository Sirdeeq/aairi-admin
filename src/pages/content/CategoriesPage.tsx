import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCategory, listCategories } from '@/features/content/api';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';

export function CategoriesPage({ embedded = false }: { embedded?: boolean }) {
  const queryClient = useQueryClient();
  const canManage = useAuthStore((s) => s.hasPermission('categories.manage'));
  const [name, setName] = useState('');
  const query = useQuery({ queryKey: ['cms-categories'], queryFn: listCategories });

  const create = useMutation({
    mutationFn: () => createCategory(name),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Category added' });
      setName('');
      void queryClient.invalidateQueries({ queryKey: ['cms-categories'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Could not create category' }),
  });

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeader title="Categories" description="Used to group published media items on the public newsroom." />
      ) : null}
      {canManage && (
        <Card>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              create.mutate();
            }}
          >
            <div className="min-w-56 flex-1">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            </div>
            <Button type="submit" disabled={create.isPending || name.trim().length < 2}>
              Add category
            </Button>
          </form>
        </Card>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Slug</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(query.data?.items || []).map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.name}</TableCell>
              <TableCell className="text-fg-secondary">{item.slug}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
