import { useEffect } from 'react';
import { AlertCircleIcon, CarIcon, HomeIcon, InboxIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ClaimPriority, ClaimQueueItemDto } from '@/types/claims';
import { formatCurrency, formatSlaCountdown, formatStatusLabel } from '@/utils/formatters';

interface CaseloadQueueProps {
  items: ClaimQueueItemDto[];
  totalItems: number;
  selectedClaimId: number | null;
  isLoading: boolean;
  onSelectClaim: (claimId: number) => void;
  onResetFilters?: () => void;
}

const PRIORITY_STYLES: Record<ClaimPriority, string> = {
  CRITICAL: 'bg-red-50 text-red-700 border-red-200',
  HIGH: 'bg-amber-50 text-amber-800 border-amber-200',
  MEDIUM: 'bg-sky-50 text-sky-800 border-sky-200',
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function CaseloadQueue({
  items,
  totalItems,
  selectedClaimId,
  isLoading,
  onSelectClaim,
  onResetFilters,
}: CaseloadQueueProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (items.length === 0) return;

      if (event.key === 'j' || event.key === 'ArrowDown') {
        event.preventDefault();
        const idx = items.findIndex((item) => item.id === selectedClaimId);
        const next = items[Math.min(items.length - 1, idx + 1)] ?? items[0];
        onSelectClaim(next.id);
      } else if (event.key === 'k' || event.key === 'ArrowUp') {
        event.preventDefault();
        const idx = items.findIndex((item) => item.id === selectedClaimId);
        const prev = items[Math.max(0, idx - 1)] ?? items[0];
        onSelectClaim(prev.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items, selectedClaimId, onSelectClaim]);

  return (
    <section
      aria-label="Caseload Queue"
      className="flex h-full flex-col rounded-lg border bg-card overflow-hidden"
    >
      <div className="flex items-center justify-between border-b px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Caseload Queue</h2>
          <Badge variant="secondary" className="font-mono tabular-nums">
            {totalItems}
          </Badge>
        </div>
        <span className="text-[11px] text-muted-foreground hidden sm:inline">
          Sorted by SLA urgency · j/k to navigate
        </span>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2.5 p-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : items.length === 0 ? (
        <Empty className="m-4">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <InboxIcon />
            </EmptyMedia>
            <EmptyTitle>No matching claims</EmptyTitle>
            <EmptyDescription>
              Adjust your market, status, or search filters to view other claims.
            </EmptyDescription>
          </EmptyHeader>
          {onResetFilters && (
            <EmptyContent>
              <Button variant="outline" size="sm" onClick={onResetFilters}>
                Clear all filters
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <ScrollArea className="h-[calc(100vh-300px)] min-h-[420px]">
          <div className="flex flex-col divide-y">
            {items.map((claim) => {
              const isSelected = claim.id === selectedClaimId;
              return (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => onSelectClaim(claim.id)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={cn(
                    'flex w-full flex-col gap-2 px-3.5 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring',
                    isSelected && 'bg-accent/70 border-l-2 border-l-primary',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {claim.lineOfBusiness === 'MOTOR' ? (
                        <CarIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      ) : (
                        <HomeIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate font-mono text-xs font-semibold text-foreground">
                        {claim.claimNumber}
                      </span>
                      <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0">
                        {claim.marketCode}
                      </Badge>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn('text-[10px] px-1.5 py-0', PRIORITY_STYLES[claim.priority])}
                    >
                      {claim.priority}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{claim.claimantName}</div>
                      <div className="truncate text-xs text-muted-foreground font-mono">
                        {claim.policyNumber} · {claim.assignedAdjuster}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex items-center justify-end gap-1 font-mono text-xs font-semibold tabular-nums">
                        {claim.overLimitWarning && (
                          <AlertCircleIcon
                            aria-label="Over policy limit"
                            className="size-3.5 text-destructive"
                          />
                        )}
                        {formatCurrency(claim.netOutstandingExposure, claim.currency)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">Net exposure</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <Badge variant="secondary" className="text-[11px]">
                      {formatStatusLabel(claim.status)}
                    </Badge>
                    <span
                      className={cn(
                        'text-[11px] font-mono tabular-nums',
                        claim.slaBreached ? 'font-semibold text-destructive' : 'text-muted-foreground',
                      )}
                    >
                      {formatSlaCountdown(claim.slaDueAt, claim.slaBreached)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </section>
  );
}
