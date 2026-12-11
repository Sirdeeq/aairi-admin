import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/feedback/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/stores/toastStore';
import type { ThemeMode } from '@/types/auth';
import { adminStatusLabel, useServerReadiness } from '@/hooks/useServerReadiness';

interface SettingsPayload {
  settings: {
    organisation?: { name?: string; shortName?: string; initiator?: string };
    theme?: { defaultTheme?: ThemeMode };
  };
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const readiness = useServerReadiness();
  const query = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiRequest<SettingsPayload>('/admin/settings'),
  });
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [initiator, setInitiator] = useState('');
  const [defaultTheme, setDefaultTheme] = useState<ThemeMode>('dark');

  useEffect(() => {
    const settings = query.data?.settings;
    if (!settings) return;
    setName(settings.organisation?.name ?? '');
    setShortName(settings.organisation?.shortName ?? '');
    setInitiator(settings.organisation?.initiator ?? '');
    setDefaultTheme(settings.theme?.defaultTheme ?? 'dark');
  }, [query.data]);

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/admin/settings', {
        method: 'PATCH',
        body: {
          organisation: { name, shortName, initiator },
          theme: { defaultTheme },
        },
      }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'Settings saved' });
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        description="Organisation identity and default appearance. Secrets, database credentials and payment keys are never shown here."
      />
      {query.isLoading && <Skeleton className="h-64" />}
      {query.isError && <ErrorState description="Unable to load settings." onRetry={() => void query.refetch()} />}
      <Card>
        <h2 className="font-display text-base font-semibold">System status</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-fg-secondary">Backend</dt>
            <dd>{adminStatusLabel(readiness.status, readiness.ready)}</dd>
          </div>
          <div>
            <dt className="text-fg-secondary">Database</dt>
            <dd>{readiness.database === 'connected' ? 'Ready' : readiness.database === 'disconnected' ? 'Unavailable' : 'Unknown'}</dd>
          </div>
          <div>
            <dt className="text-fg-secondary">Last successful connection</dt>
            <dd>{readiness.lastSuccessAt ? new Date(readiness.lastSuccessAt).toLocaleString() : 'Not yet'}</dd>
          </div>
          <div>
            <dt className="text-fg-secondary">Latest health-check time</dt>
            <dd>{readiness.lastLatencyMs != null ? `${readiness.lastLatencyMs} ms` : '—'}</dd>
          </div>
        </dl>
        {readiness.lastError ? <p className="mt-3 text-sm text-fg-secondary">{readiness.lastError}</p> : null}
        <div className="mt-4">
          <Button type="button" variant="outline" onClick={() => void readiness.retry()}>
            Retry connection
          </Button>
        </div>
      </Card>
      {query.data && (
        <Card>
          <form
            className="grid max-w-2xl gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate();
            }}
          >
            <div>
              <Label>Organisation name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label>Short name</Label>
              <Input value={shortName} onChange={(e) => setShortName(e.target.value)} required />
            </div>
            <div>
              <Label>Initiating organisation</Label>
              <Input value={initiator} onChange={(e) => setInitiator(e.target.value)} required />
            </div>
            <div>
              <Label>Default application theme</Label>
              <Select value={defaultTheme} onChange={(e) => setDefaultTheme(e.target.value as ThemeMode)}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="dark-grey">Dark grey</option>
              </Select>
              <p className="mt-1 text-xs text-fg-secondary">This is the organisation default. Your personal theme still lives in this browser.</p>
            </div>
            {mutation.isError && <p className="text-sm text-error">{mutation.error.message}</p>}
            <div>
              <Button type="submit" disabled={mutation.isPending}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
