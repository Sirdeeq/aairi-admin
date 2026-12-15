import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Download, Globe } from 'lucide-react';
import { apiRequest, getApiBaseUrl } from '@/services/api/client';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/shared/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

type Range = 'today' | 'yesterday' | '7d' | '30d' | '90d' | '12m' | 'custom';
type Tab = 'overview' | 'pages' | 'sources' | 'audience' | 'realtime' | 'content' | 'combined';

interface CardMetric {
  label: string;
  value: number;
  changePct: number;
  trend: 'up' | 'down' | 'flat';
  format: 'number' | 'duration' | 'percent';
}

function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}m ${total % 60}s`;
}

function formatValue(card: CardMetric) {
  if (card.format === 'duration') return formatDuration(card.value);
  if (card.format === 'percent') return `${card.value}%`;
  return new Intl.NumberFormat('en-GB').format(card.value);
}

export function AnalyticsPage() {
  const canAairi = useAuthStore((s) => s.hasPermission('analytics.property.aairi'));
  const canAcl = useAuthStore((s) => s.hasPermission('analytics.property.acl'));
  const canExport = useAuthStore((s) => s.hasPermission('analytics.export'));
  const canCombined = canAairi && canAcl;
  const [property, setProperty] = useState(canAairi ? 'aairi' : 'acl');
  const [range, setRange] = useState<Range>('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [sort, setSort] = useState('views');
  const [seriesMetric, setSeriesMetric] = useState<'visitors' | 'unique_visitors' | 'page_views'>('page_views');

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ property, range });
    if (range === 'custom' && from && to) {
      params.set('from', from);
      params.set('to', to);
    }
    if (tab === 'pages') params.set('sort', sort);
    return params.toString();
  }, [property, range, from, to, tab, sort]);

  const overview = useQuery({
    queryKey: ['analytics-overview', queryString],
    queryFn: () => apiRequest<{ cards: CardMetric[]; empty: boolean; range: { from: string; to: string } }>(`/admin/analytics/overview?${queryString}`),
  });
  const traffic = useQuery({
    queryKey: ['analytics-traffic', queryString],
    queryFn: () => apiRequest<{ series: Array<{ day: string; visitors: number; unique_visitors: number; page_views: number }> }>(`/admin/analytics/traffic?${queryString}`),
  });
  const pages = useQuery({
    queryKey: ['analytics-pages', queryString],
    enabled: tab === 'pages' || tab === 'overview',
    queryFn: () =>
      apiRequest<{ items: Array<{ path: string; title: string; views: number; uniqueViews: number; avgTimeMs: number; engagement: number }> }>(
        `/admin/analytics/pages?${queryString}`,
      ),
  });
  const sources = useQuery({
    queryKey: ['analytics-sources', queryString],
    enabled: tab === 'sources',
    queryFn: () => apiRequest<{ grouped: Record<string, number>; items: Array<{ source: string; platform: string | null; sessions: number }> }>(`/admin/analytics/sources?${queryString}`),
  });
  const audience = useQuery({
    queryKey: ['analytics-audience', queryString],
    enabled: tab === 'audience',
    queryFn: () =>
      apiRequest<{
        countries: Array<{ label: string; total: number }>;
        devices: Array<{ label: string; total: number }>;
        browsers: Array<{ label: string; total: number }>;
        os: Array<{ label: string; total: number }>;
      }>(`/admin/analytics/audience?${queryString}`),
  });
  const realtime = useQuery({
    queryKey: ['analytics-realtime', property],
    enabled: tab === 'realtime' || tab === 'overview',
    refetchInterval: 15000,
    queryFn: () =>
      apiRequest<{ active: number; pages: Array<{ path: string; visitors: number }>; devices: Array<{ label: string; total: number }>; recent: Array<{ event_type: string; path: string; occurred_at: string }> }>(
        `/admin/analytics/realtime?property=${property}`,
      ),
  });
  const content = useQuery({
    queryKey: ['analytics-content', queryString],
    enabled: tab === 'content',
    queryFn: () =>
      apiRequest<{ items: Array<{ id: number; title: string; views: number; likes: number; downloads: number; avgTimeMs: number; status: string; contentType: string }> }>(
        `/admin/analytics/content?${queryString}`,
      ),
  });
  const combined = useQuery({
    queryKey: ['analytics-combined'],
    enabled: tab === 'combined' && canCombined,
    queryFn: () =>
      apiRequest<{
        combined: { visitors: number; pageViews: number; sessions: number };
        aairi: { visitors: number; pageViews: number; sessions: number };
        acl: { visitors: number; pageViews: number; sessions: number };
      }>('/admin/analytics/combined'),
  });

  async function exportReport(format: 'csv' | 'pdf') {
    const response = await fetch(`${getApiBaseUrl()}/admin/analytics/export?${queryString}&format=${format}`, {
      credentials: 'include',
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-${property}.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const empty = overview.data?.empty;
  const series = traffic.data?.series || [];
  const max = Math.max(1, ...series.map((point) => Number(point[seriesMetric] || 0)));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website analytics"
        description="Live visitor, page and content engagement for the selected website. Figures come from recorded events after visitors consent to analytics cookies."
        actions={
          canExport ? (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => void exportReport('csv')}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
              <Button variant="outline" onClick={() => void exportReport('pdf')}>
                <Download className="h-4 w-4" />
                PDF
              </Button>
            </div>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2">
        {canAairi ? (
          <Button size="sm" variant={property === 'aairi' ? 'primary' : 'outline'} onClick={() => setProperty('aairi')}>
            AAIRI
          </Button>
        ) : null}
        {canAcl ? (
          <Button size="sm" variant={property === 'acl' ? 'primary' : 'outline'} onClick={() => setProperty('acl')}>
            ACL
          </Button>
        ) : null}
        <Select value={range} onChange={(e) => setRange(e.target.value as Range)} className="w-40">
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
          <option value="12m">Last 12 months</option>
          <option value="custom">Custom range</option>
        </Select>
        {range === 'custom' ? (
          <>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
          </>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['overview', 'pages', 'sources', 'audience', 'realtime', 'content', ...(canCombined ? (['combined'] as const) : [])] as Tab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn('rounded-full px-3 py-1.5 text-sm capitalize', tab === item ? 'bg-selected text-primary' : 'text-fg-secondary hover:bg-hover')}
          >
            {item}
          </button>
        ))}
      </div>

      {overview.isError && <ErrorState description="Unable to load analytics." onRetry={() => void overview.refetch()} />}
      {overview.isLoading && <Skeleton className="h-40" />}

      {empty && tab !== 'combined' ? (
        <EmptyState
          icon={Activity}
          title="No analytics data available yet"
          description="Visitor activity will appear here as people interact with your website and accept analytics cookies."
        />
      ) : null}

      {tab === 'overview' && overview.data && !empty ? (
        <>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            {overview.data.cards.map((card) => (
              <div key={card.label} className="bg-surface px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-secondary">{card.label}</p>
                <p className="mt-1 font-display text-2xl font-semibold tabular">{formatValue(card)}</p>
                <p className={cn('mt-1 text-xs', card.trend === 'up' ? 'text-success' : card.trend === 'down' ? 'text-danger' : 'text-muted')}>
                  {card.trend === 'up' ? '▲' : card.trend === 'down' ? '▼' : '–'} {card.changePct}% vs previous period
                </p>
              </div>
            ))}
          </div>
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold">Traffic overview</h2>
              <Select value={seriesMetric} onChange={(e) => setSeriesMetric(e.target.value as typeof seriesMetric)} className="w-44">
                <option value="page_views">Page views</option>
                <option value="visitors">Visitors</option>
                <option value="unique_visitors">Unique visitors</option>
              </Select>
            </div>
            {series.length === 0 ? (
              <p className="py-8 text-center text-sm text-fg-secondary">No traffic in this range.</p>
            ) : (
              <div className="flex h-48 items-end gap-1">
                {series.map((point) => (
                  <div key={point.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <div
                      className="w-full rounded-sm bg-primary/80"
                      style={{ height: `${Math.max(4, (Number(point[seriesMetric] || 0) / max) * 100)}%` }}
                      title={`${point.day}: ${point[seriesMetric]}`}
                    />
                    <span className="hidden text-[10px] text-fg-secondary sm:block">{String(point.day).slice(5)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <h2 className="font-display text-base font-semibold">Active now</h2>
            <p className="mt-1 text-3xl font-semibold tabular">{realtime.data?.active ?? 0}</p>
            <p className="text-xs text-muted">Sessions with activity in the last 5 minutes</p>
          </Card>
        </>
      ) : null}

      {tab === 'pages' ? (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Page performance</h2>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-40">
              <option value="views">Views</option>
              <option value="engagement">Engagement</option>
              <option value="time">Time spent</option>
            </Select>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Page</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Unique views</TableHead>
                <TableHead>Avg. time</TableHead>
                <TableHead>Engagement</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(pages.data?.items || []).map((item) => (
                <TableRow key={item.path}>
                  <TableCell>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-muted">{item.path}</p>
                  </TableCell>
                  <TableCell>{item.views}</TableCell>
                  <TableCell>{item.uniqueViews}</TableCell>
                  <TableCell>{formatDuration(item.avgTimeMs)}</TableCell>
                  <TableCell>{item.engagement}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : null}

      {tab === 'sources' ? (
        <Card>
          <h2 className="mb-4 font-display text-base font-semibold">Traffic sources</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(sources.data?.grouped || {}).map(([label, total]) => (
              <div key={label} className="rounded-md border border-border p-3">
                <p className="text-xs uppercase text-fg-secondary">{label}</p>
                <p className="text-2xl font-semibold">{total}</p>
              </div>
            ))}
          </div>
          <Table className="mt-4">
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead>Sessions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(sources.data?.items || []).map((item, index) => (
                <TableRow key={`${item.source}-${item.platform}-${index}`}>
                  <TableCell className="capitalize">{item.source}</TableCell>
                  <TableCell>{item.platform || '—'}</TableCell>
                  <TableCell>{item.sessions}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : null}

      {tab === 'audience' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {(['countries', 'devices', 'browsers', 'os'] as const).map((key) => (
            <Card key={key}>
              <h2 className="mb-3 font-display text-base font-semibold capitalize">{key === 'os' ? 'Operating system' : key}</h2>
              {(audience.data?.[key] || []).map((item) => (
                <div key={item.label} className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0">
                  <span>{item.label}</span>
                  <span className="tabular">{item.total}</span>
                </div>
              ))}
            </Card>
          ))}
        </div>
      ) : null}

      {tab === 'realtime' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <p className="text-xs uppercase text-fg-secondary">Active visitors</p>
            <p className="font-display text-4xl font-semibold">{realtime.data?.active ?? 0}</p>
            <div className="mt-4 space-y-2">
              {(realtime.data?.pages || []).map((item) => (
                <div key={item.path} className="flex justify-between text-sm">
                  <span className="truncate pr-4">{item.path}</span>
                  <span>{item.visitors}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 font-display text-base font-semibold">Recent activity</h2>
            {(realtime.data?.recent || []).map((item, index) => (
              <p key={`${item.occurred_at}-${index}`} className="border-b border-border py-2 text-xs last:border-0">
                <span className="font-semibold">{item.event_type}</span> {item.path}
              </p>
            ))}
          </Card>
        </div>
      ) : null}

      {tab === 'content' ? (
        <Card>
          <h2 className="mb-3 font-display text-base font-semibold">Content performance</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Article / media</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Likes</TableHead>
                <TableHead>Downloads</TableHead>
                <TableHead>Avg. reading time</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(content.data?.items || []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-muted">{item.contentType}</p>
                  </TableCell>
                  <TableCell>{item.views}</TableCell>
                  <TableCell>{item.likes}</TableCell>
                  <TableCell>{item.downloads}</TableCell>
                  <TableCell>{formatDuration(item.avgTimeMs)}</TableCell>
                  <TableCell className="capitalize">{item.status || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : null}

      {tab === 'combined' && combined.data ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-xs uppercase text-fg-secondary">Combined visitors</p>
            <p className="text-3xl font-semibold">{combined.data.combined.visitors}</p>
          </Card>
          <Card>
            <p className="text-xs uppercase text-fg-secondary">AAIRI page views</p>
            <p className="text-3xl font-semibold">{combined.data.aairi.pageViews}</p>
          </Card>
          <Card>
            <p className="text-xs uppercase text-fg-secondary">ACL page views</p>
            <p className="text-3xl font-semibold">{combined.data.acl.pageViews}</p>
          </Card>
        </div>
      ) : null}
      {tab === 'combined' && !canCombined ? (
        <EmptyState icon={Globe} title="Combined view unavailable" description="You need access to both AAIRI and ACL analytics properties." />
      ) : null}
    </div>
  );
}
