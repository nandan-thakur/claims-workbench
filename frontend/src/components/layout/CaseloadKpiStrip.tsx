import { AlertTriangleIcon, BriefcaseIcon, DollarSignIcon, WrenchIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { WorkbenchSummaryDto } from '@/types/claims';
import { formatCurrency } from '@/utils/formatters';

interface CaseloadKpiStripProps {
  summary?: WorkbenchSummaryDto;
  isLoading: boolean;
}

export function CaseloadKpiStrip({ summary, isLoading }: CaseloadKpiStripProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card size="sm">
        <CardHeader className="flex flex-row items-center justify-between pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">Open Caseload</CardTitle>
          <BriefcaseIcon className="size-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums">
            {summary?.openClaimsCount ?? 0}
          </div>
          <p className="text-xs text-muted-foreground">Active motor &amp; property claims</p>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader className="flex flex-row items-center justify-between pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            SLA Breached / At Risk
          </CardTitle>
          <AlertTriangleIcon className="size-4 text-amber-600" />
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-destructive">
              {summary?.slaBreachedCount ?? 0}
            </span>
            <span className="text-sm text-muted-foreground">
              / {summary?.slaAtRiskCount ?? 0} due &le;24h
            </span>
          </div>
          <p className="text-xs text-muted-foreground">Prioritize breached items first</p>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader className="flex flex-row items-center justify-between pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Net Liability Exposure
          </CardTitle>
          <DollarSignIcon className="size-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums">
            {formatCurrency(summary?.totalNetExposureUsd ?? 0, 'USD')}
          </div>
          <p className="text-xs text-muted-foreground">USD-normalized net reserve</p>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader className="flex flex-row items-center justify-between pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Repairer Outbox Attention
          </CardTitle>
          <WrenchIcon className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums">
            {summary?.pendingRepairerCount ?? 0}
          </div>
          <p className="text-xs text-muted-foreground">Claims with queued or failed dispatches</p>
        </CardContent>
      </Card>
    </div>
  );
}
