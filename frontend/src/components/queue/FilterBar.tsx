import { RotateCcwIcon, SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  resetFilters,
  setActiveAdjuster,
  setLobFilter,
  setMarketFilter,
  setSearch,
  setSlaAtRiskOnly,
  setStatusFilter,
} from '@/store/workbenchSlice';
import type { ClaimStatus, LineOfBusiness, MarketCode, MarketDto } from '@/types/claims';
import { formatStatusLabel } from '@/utils/formatters';

const ALL_STATUSES: ClaimStatus[] = [
  'FNOL_RECEIVED',
  'UNDER_REVIEW',
  'AWAITING_DOCUMENTS',
  'REPAIR_AUTHORIZED',
  'IN_REPAIR',
  'SETTLEMENT_PENDING',
  'SETTLED',
  'CLOSED',
  'REJECTED',
];

interface FilterBarProps {
  markets: MarketDto[];
  adjusters: string[];
  isAdmin: boolean;
}

export function FilterBar({ markets, adjusters, isAdmin }: FilterBarProps) {
  const dispatch = useAppDispatch();
  const { activeAdjuster, marketFilter, lobFilter, statusFilter, slaAtRiskOnly, search } =
    useAppSelector((state) => state.workbench);

  const hasFilters =
    (isAdmin && activeAdjuster !== 'ALL') ||
    marketFilter !== 'ALL' ||
    lobFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    slaAtRiskOnly ||
    search.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border bg-card p-3">
      <div className="relative min-w-[210px] flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search claims"
          value={search}
          onChange={(e) => dispatch(setSearch(e.target.value))}
          placeholder="Search claim #, claimant, or policy..."
          className="pl-8"
        />
      </div>

      <Select
        value={marketFilter}
        onValueChange={(val) => {
          if (val) dispatch(setMarketFilter(val as MarketCode | 'ALL'));
        }}
      >
              <SelectTrigger aria-label="Filter by market" className="w-[165px]">
                <SelectValue>
                  {(val: string) => {
                    if (!val || val === 'ALL') return 'All 6 Markets';
                    const market = markets.find((m) => m.code === val);
                    return market ? `${market.code} — ${market.name}` : val;
                  }}
                </SelectValue>
              </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="ALL">All 6 Markets</SelectItem>
            {markets.map((m) => (
              <SelectItem key={m.code} value={m.code}>
                {m.code} — {m.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <ToggleGroup
        variant="outline"
        size="sm"
        value={[lobFilter]}
        onValueChange={(values) => {
          const next = values[0] as LineOfBusiness | 'ALL' | undefined;
          if (next) dispatch(setLobFilter(next));
        }}
      >
        <ToggleGroupItem value="ALL">All LOB</ToggleGroupItem>
        <ToggleGroupItem value="MOTOR">Motor</ToggleGroupItem>
        <ToggleGroupItem value="PROPERTY">Property</ToggleGroupItem>
      </ToggleGroup>

      <Select
        value={statusFilter}
        onValueChange={(val) => {
          if (val) dispatch(setStatusFilter(val as ClaimStatus | 'ALL'));
        }}
      >
        <SelectTrigger aria-label="Filter by status" className="w-[175px]">
          <SelectValue>
            {(val: string) =>
              !val || val === 'ALL' ? 'All Statuses' : formatStatusLabel(val as ClaimStatus)
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="ALL">All Statuses</SelectItem>
            {ALL_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {formatStatusLabel(s)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {isAdmin && (
        <Select
          value={activeAdjuster}
          onValueChange={(val) => {
            if (val) dispatch(setActiveAdjuster(val));
          }}
        >
          <SelectTrigger aria-label="Filter by adjuster" className="w-[175px]">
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
      )}

      <Toggle
        variant="outline"
        size="sm"
        pressed={slaAtRiskOnly}
        onPressedChange={(pressed) => dispatch(setSlaAtRiskOnly(pressed))}
      >
        SLA At-Risk Only
      </Toggle>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => dispatch(resetFilters())}>
          <RotateCcwIcon data-icon="inline-start" />
          Reset
        </Button>
      )}
    </div>
  );
}
