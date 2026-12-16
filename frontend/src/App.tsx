import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetReferenceDataQuery, useGetWorkbenchSummaryQuery } from '@/store/claimsApi';
import { useAppSelector } from '@/store/hooks';
import { formatCurrency } from '@/utils/formatters';

export function App() {
  const { activeAdjuster, marketFilter } = useAppSelector((state) => state.workbench);
  const { data: refData, isLoading: refLoading } = useGetReferenceDataQuery();
  const { data: summary, isLoading: summaryLoading } = useGetWorkbenchSummaryQuery({
    adjuster: activeAdjuster,
    marketCode: marketFilter,
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-sidebar text-sidebar-foreground border-b border-sidebar-border px-6 py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-semibold tracking-tight text-base">ProtectYou Insurance</span>
            <Badge variant="secondary">Claims Workbench</Badge>
          </div>
          <span className="text-xs text-sidebar-foreground/80 font-mono">
            {refLoading ? 'Connecting...' : `${refData?.markets.length ?? 0} Markets Connected`}
          </span>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
        <Card>
          <CardHeader>
            <CardTitle>Workbench Foundation Ready (Phase 4)</CardTitle>
            <CardDescription>
              Vite + React 19 + shadcn/ui + Redux Toolkit (RTK Query) + React Hook Form + Zod connected to Spring Boot 4 API.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {summaryLoading ? (
              <>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </>
            ) : (
              <>
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">Open Claims</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums">
                    {summary?.openClaimsCount ?? 0}
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">SLA Breached / At Risk</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums">
                    {summary?.slaBreachedCount ?? 0} / {summary?.slaAtRiskCount ?? 0}
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">Net Exposure (USD)</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums">
                    {formatCurrency(summary?.totalNetExposureUsd ?? 0, 'USD')}
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">Pending Repairer Actions</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums">
                    {summary?.pendingRepairerCount ?? 0}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default App;
