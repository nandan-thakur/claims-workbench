import { PlusIcon, ShieldCheckIcon, UserCheckIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setActiveAdjuster } from '@/store/workbenchSlice';

interface TopHeaderBarProps {
  adjusters: string[];
  marketsCount: number;
  isConnected: boolean;
  onNewClaimClick: () => void;
}

export function TopHeaderBar({
  adjusters,
  marketsCount,
  isConnected,
  onNewClaimClick,
}: TopHeaderBarProps) {
  const dispatch = useAppDispatch();
  const activeAdjuster = useAppSelector((state) => state.workbench.activeAdjuster);

  return (
    <header className="bg-sidebar text-sidebar-foreground border-b border-sidebar-border px-4 py-2.5 lg:px-6">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <ShieldCheckIcon className="size-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight">ProtectYou Insurance</span>
              <Badge variant="secondary" className="text-[11px]">
                Claims Workbench
              </Badge>
            </div>
            <span className="text-xs text-sidebar-foreground/70">
              {isConnected
                ? `${marketsCount} Markets Live · Motor & Property Operations`
                : 'Connecting to Claims API...'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-accent/60 px-2.5 py-1">
            <UserCheckIcon className="size-3.5 text-sidebar-foreground/75" />
            <span className="text-xs text-sidebar-foreground/75 hidden sm:inline">Adjuster:</span>
            <Select
              value={activeAdjuster}
              onValueChange={(val) => {
                if (val) dispatch(setActiveAdjuster(val));
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label="Active adjuster"
                className="h-6 border-0 bg-transparent px-1 text-xs text-sidebar-foreground focus-visible:ring-sidebar-ring"
              >
                <SelectValue>
                  {(val: string) => (!val || val === 'ALL' ? 'All Adjusters' : val)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="ALL">All Adjusters</SelectItem>
                  {adjusters.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <Button size="sm" onClick={onNewClaimClick}>
            <PlusIcon data-icon="inline-start" />
            New FNOL Claim
          </Button>
        </div>
      </div>
    </header>
  );
}
