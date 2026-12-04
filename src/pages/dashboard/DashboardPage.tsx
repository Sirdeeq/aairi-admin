import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Download, Landmark, Shield } from 'lucide-react';
import { apiRequest } from '@/services/api/client';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/shared/page-header';
import { Kpi, KpiGrid } from '@/components/shared/kpi';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarList } from '@/components/charts/bar-list';
import { TrendChart } from '@/components/charts/trend-chart';
import { downloadCsv } from '@/lib/exportCsv';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';

type Range = '7d' | '30d' | '90d' | 'all';

interface Overview {
  cycle: string;
  range: Range;
  applications: {
    total: number | null;
    today: number | null;
    awaitingReview: number | null;
    underReview: number | null;
    shortlisted: number | null;
    notSelected: number | null;
    changePct: number | null;
  };
  investors: { total: number | null; changePct: number | null };
  sponsorships: { total: number | null };
  enquiries: { contact: number | null; aclEoi: number | null };
  finance: {
    pendingBankVerifications: number | null;
    verifiedPayments: number | null;
    failedAttempts: number | null;
  };
  charts: {
    applicationTrend: Array<{ day: string; total: number }>;
    statusDistribution: Array<{ label: string; total: number }>;
    countries: Array<{ label: string; total: number }>;
    valueChains: Array<{ label: string; total: number }>;
    paymentMethods: Array<{ label: string; total: number; amount: number }>;
  };
  funnel: {
    received: number | null;
    underReview: number | null;
    shortlisted: number | null;
  };
  recentApplications: Array<{
    id: number;
    reference_number: string;
    enterprise_name: string;
    country_of_operation: string;
    primary_value_chain: string;
    status: string;
    created_at: string;
  }>;
  pendingTransfers: Array<{
    id: number;
    attempt_reference: string;
    invoice_number: string;
    enterprise_name: string;
    review_status: string;
    declared_amount: number | string;
    declared_currency: string;
    created_at: string;
  }>;
  recentActivity: Array<{
    id: number;
    action: string;
    resource_type: string;
    outcome: string;
    created_at: string;
  }>;
}

function changeHint(changePct: number | null, range: Range) {
  if (range === 'all' || changePct == null) return undefined;
  const sign = changePct > 0 ? '+' : '';
  return `${sign}${changePct}% vs previous ${range}`;
}

function statusTone(status: string) {
  if (status === 'shortlisted' || status === 'success') return 'success' as const;
  if (status === 'not_selected' || status === 'failure' || status === 'rejected') return 'error' as const;
  if (status === 'under_review' || status === 'awaiting_verification') return 'warning' as const;
  return 'neutral' as const;
}

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const [range, setRange] = useState<Range>('30d');
  const query = useQuery({
    queryKey: ['dashboard-overview', range],
    queryFn: () => apiRequest<Overview>(`/admin/dashboard/overview?range=${range}`),
  });

  const data = query.data;
  useEffect(() => {
    if (location.hash !== '#analytics' || !data) return;
    document.getElementById('analytics')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash, data]);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  function exportOverview() {
    if (!data) return;
    downloadCsv(`aairi-dashboard-${data.range}.csv`, [
      { metric: 'cycle', value: data.cycle },
      { metric: 'range', value: data.range },
      { metric: 'applications', value: data.applications.total },
      { metric: 'applications_today', value: data.applications.today },
      { metric: 'awaiting_review', value: data.applications.awaitingReview },
      { metric: 'under_review', value: data.applications.underReview },
      { metric: 'shortlisted', value: data.applications.shortlisted },
      { metric: 'not_selected', value: data.applications.notSelected },
      { metric: 'investor_interests', value: data.investors.total },
      { metric: 'sponsorships', value: data.sponsorships.total },
      { metric: 'contact_enquiries', value: data.enquiries.contact },
      { metric: 'acl_eoi', value: data.enquiries.aclEoi },
      { metric: 'verified_payments', value: data.finance.verifiedPayments },
      { metric: 'pending_bank_verifications', value: data.finance.pendingBankVerifications },
      { metric: 'failed_attempts', value: data.finance.failedAttempts },
    ]);
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${greeting}${user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}`}
        description={`AAIRI ${data?.cycle ?? '2026–2027'} cycle. Counts come from MySQL for the selected window. Percentage change is shown only when a previous window has data.`}
        actions={
          <>
            <Select
              className="w-40"
              value={range}
              onChange={(event) => setRange(event.target.value as Range)}
              aria-label="Date range"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All time</option>
            </Select>
            <Button variant="outline" size="sm" onClick={exportOverview} disabled={!data}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </>
        }
      />
      {query.isLoading && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-none" />
          ))}
        </div>
      )}
      {query.isError && (
        <ErrorState description="Unable to load dashboard statistics." onRetry={() => void query.refetch()} />
      )}
      {data && (
        <>
          <KpiGrid>
            <Kpi
              label="Applications"
              value={data.applications.total ?? '—'}
              hint={changeHint(data.applications.changePct, data.range)}
            />
            <Kpi label="Received today" value={data.applications.today ?? '—'} />
            <Kpi label="Awaiting review" value={data.applications.awaitingReview ?? '—'} />
            <Kpi label="Under review" value={data.applications.underReview ?? '—'} />
            <Kpi label="Shortlisted" value={data.applications.shortlisted ?? '—'} />
            <Kpi label="Not selected" value={data.applications.notSelected ?? '—'} />
            <Kpi
              label="Investor interests"
              value={data.investors.total ?? '—'}
              hint={changeHint(data.investors.changePct, data.range)}
            />
            <Kpi label="Sponsorships" value={data.sponsorships.total ?? '—'} />
          </KpiGrid>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">Enquiries</p>
              <p className="mt-2 font-display text-2xl font-semibold tabular">{data.enquiries.contact ?? '—'}</p>
              <p className="mt-1 text-sm text-fg-secondary">Contact form · ACL EOIs {data.enquiries.aclEoi ?? '—'}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">Payments</p>
              <p className="mt-2 font-display text-2xl font-semibold tabular">
                {data.finance.verifiedPayments ?? '—'}
              </p>
              <p className="mt-1 text-sm text-fg-secondary">
                Verified in window · failed attempts {data.finance.failedAttempts ?? '—'}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">SWIFT queue</p>
              <p className="mt-2 font-display text-2xl font-semibold tabular">
                {data.finance.pendingBankVerifications ?? '—'}
              </p>
              <p className="mt-1 text-sm text-fg-secondary">Awaiting or under verification</p>
            </Card>
          </div>

          <section id="analytics" className="space-y-4">
            <h2 className="font-display text-lg font-semibold">Analytics</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                  Applications over time
                </p>
                <TrendChart points={data.charts.applicationTrend} empty="No applications in this window." />
              </Card>
              <Card>
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-fg-secondary">Status mix</p>
                <BarList items={data.charts.statusDistribution} empty="No status data in this window." />
              </Card>
              <Card>
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                  Country of operation
                </p>
                <BarList items={data.charts.countries} empty="No country data in this window." />
              </Card>
              <Card>
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                  Primary value chain
                </p>
                <BarList items={data.charts.valueChains} empty="No value chain data in this window." />
              </Card>
            </div>
            {data.charts.paymentMethods.length > 0 && (
              <Card>
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                  Verified payment methods
                </p>
                <BarList
                  items={data.charts.paymentMethods.map((item) => ({
                    label: `${formatStatus(item.label)} (${item.total})`,
                    total: item.amount,
                  }))}
                  empty="No verified payments in this window."
                />
              </Card>
            )}
            <Card>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                Review funnel (current status in window)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-fg-secondary">Received</p>
                  <p className="font-display text-2xl font-semibold tabular">{data.funnel.received ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-fg-secondary">Under review</p>
                  <p className="font-display text-2xl font-semibold tabular">{data.funnel.underReview ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-fg-secondary">Shortlisted</p>
                  <p className="font-display text-2xl font-semibold tabular">{data.funnel.shortlisted ?? '—'}</p>
                </div>
              </div>
            </Card>
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="p-0">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">Recent applications</p>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/applications">Open applications</Link>
                </Button>
              </div>
              {data.recentApplications.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No applications yet"
                  description="New submissions will appear here."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reference</TableHead>
                      <TableHead>Enterprise</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentApplications.map((row) => (
                      <TableRow key={row.reference_number}>
                        <TableCell className="font-medium">
                          <Link to={`/applications/${row.id}`} className="hover:underline">
                            {row.reference_number}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div>{row.enterprise_name}</div>
                          <div className="text-xs text-fg-secondary">
                            {row.country_of_operation} · {formatStatus(row.primary_value_chain)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge tone={statusTone(row.status)}>{formatStatus(row.status)}</Badge>
                        </TableCell>
                        <TableCell>{formatDateTime(row.created_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
            <Card className="p-0">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">Pending SWIFT proofs</p>
                {data.pendingTransfers.length > 0 ? (
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/finance/bank-transfers">Open queue</Link>
                  </Button>
                ) : null}
              </div>
              {data.pendingTransfers.length === 0 ? (
                <EmptyState
                  icon={Landmark}
                  title="No SWIFT proofs waiting"
                  description="Bank transfer submissions awaiting verification will list here."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Enterprise</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.pendingTransfers.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">{row.invoice_number}</TableCell>
                        <TableCell>{row.enterprise_name}</TableCell>
                        <TableCell>{formatMoney(row.declared_currency, row.declared_amount)}</TableCell>
                        <TableCell>
                          <Badge tone={statusTone(row.review_status)}>{formatStatus(row.review_status)}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          </div>

          <Card className="p-0">
            <div className="border-b border-border px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">Recent admin activity</p>
            </div>
            {data.recentActivity.length === 0 ? (
              <EmptyState
                icon={Shield}
                title="No audit events"
                description="Admin actions will appear here when you have audit access."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Resource</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentActivity.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{formatStatus(row.action)}</TableCell>
                      <TableCell>{formatStatus(row.resource_type)}</TableCell>
                      <TableCell>
                        <Badge tone={statusTone(row.outcome)}>{formatStatus(row.outcome)}</Badge>
                      </TableCell>
                      <TableCell>{formatDateTime(row.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
