import {
  BriefcaseIcon,
  LogOutIcon,
  PlusIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react';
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
import type { UserProfileDto } from '@/types/claims';

export type AdminViewMode = 'claims' | 'adjusters';

interface TopHeaderBarProps {
  user: UserProfileDto;
  adjusters: string[];
  marketsCount: number;
  isConnected: boolean;
  adminView: AdminViewMode;
  onAdminViewChange: (view: AdminViewMode) => void;
  onNewClaimClick: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

export function TopHeaderBar({
  user,
  adjusters,
  marketsCount,
  isConnected,
  adminView,
  onAdminViewChange,
  onNewClaimClick,
  onOpenProfile,
  onLogout,
}: TopHeaderBarProps) {
  const dispatch = useAppDispatch();
  const activeAdjuster = useAppSelector((state) => state.workbench.activeAdjuster);
  const isAdmin = user.role === 'ADMIN';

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
                {isAdmin ? 'Admin Console' : 'Adjuster Panel'}
              </Badge>
            </div>
            <span className="text-xs text-sidebar-foreground/70">
              {isConnected
                ? `${marketsCount} Markets Live · ${isAdmin ? 'All Caseloads' : `My Caseload (${user.fullName})`}`
                : 'Connecting to Claims API...'}
            </span>
          </div>

          {isAdmin && (
            <div className="ml-2 flex items-center gap-1 rounded-md border border-sidebar-border bg-sidebar-accent/50 p-0.5">
              <Button
                size="xs"
                variant={adminView === 'claims' ? 'secondary' : 'ghost'}
                className={
                  adminView === 'claims' ? '' : 'text-sidebar-foreground/80 hover:text-sidebar-foreground'
                }
                onClick={() => onAdminViewChange('claims')}
              >
                <BriefcaseIcon data-icon="inline-start" />
                Claims Workbench
              </Button>
              <Button
                size="xs"
                variant={adminView === 'adjusters' ? 'secondary' : 'ghost'}
                className={
                  adminView === 'adjusters' ? '' : 'text-sidebar-foreground/80 hover:text-sidebar-foreground'
                }
                onClick={() => onAdminViewChange('adjusters')}
              >
                <UsersIcon data-icon="inline-start" />
                Adjusters &amp; Access
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && adminView === 'claims' && (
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
          )}

          {(!isAdmin || adminView === 'claims') && (
            <Button size="sm" onClick={onNewClaimClick}>
              <PlusIcon data-icon="inline-start" />
              New FNOL Claim
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            className="border-sidebar-border bg-sidebar-accent/50 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
            onClick={onOpenProfile}
          >
            <UserIcon data-icon="inline-start" />
            <span className="hidden sm:inline">{user.fullName}</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {user.role}
            </Badge>
          </Button>

          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Sign out"
            className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            onClick={onLogout}
          >
            <LogOutIcon />
          </Button>
        </div>
      </div>
    </header>
  );
}
