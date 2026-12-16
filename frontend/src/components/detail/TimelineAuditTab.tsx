import { HistoryIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import type { ClaimEventDto } from '@/types/claims';
import { formatDateTime } from '@/utils/formatters';

interface TimelineAuditTabProps {
  events: ClaimEventDto[];
}

export function TimelineAuditTab({ events }: TimelineAuditTabProps) {
  if (events.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HistoryIcon />
          </EmptyMedia>
          <EmptyTitle>No audit events recorded</EmptyTitle>
          <EmptyDescription>Lifecycle, reserve, and communication actions appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Immutable Claim Audit Timeline</CardTitle>
        <CardDescription>
          Every state transition, reserve adjustment, document scan, and repairer dispatch is logged transactionally.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {events.map((event) => (
          <div key={event.id} className="flex flex-col gap-1.5 rounded-md border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {event.eventType}
                </Badge>
                <span className="text-xs font-medium">{event.actor}</span>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {formatDateTime(event.createdAt)}
              </span>
            </div>
            <p className="text-sm text-foreground">{event.summary}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
