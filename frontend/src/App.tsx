import { useEffect, useState } from 'react';
import { ArrowLeftIcon, ShieldAlertIcon } from 'lucide-react';
import { toast } from 'sonner';
import { AdminAdjustersPanel } from '@/components/admin/AdminAdjustersPanel';
import { BootstrapWelcomeScreen } from '@/components/auth/BootstrapWelcomeScreen';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { ProfileDialog } from '@/components/auth/ProfileDialog';
import { ClaimDetailPane } from '@/components/detail/ClaimDetailPane';
import { NewClaimModal } from '@/components/detail/NewClaimModal';
import { CaseloadKpiStrip } from '@/components/layout/CaseloadKpiStrip';
import { TopHeaderBar, type AdminViewMode } from '@/components/layout/TopHeaderBar';
import { CaseloadQueue } from '@/components/queue/CaseloadQueue';
import { FilterBar } from '@/components/queue/FilterBar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { logout, returnToAdmin } from '@/store/authSlice';
import {
  claimsApi,
  useGetBootstrapStatusQuery,
  useGetClaimDetailQuery,
  useGetClaimsQueueQuery,
  useGetReferenceDataQuery,
  useGetWorkbenchSummaryQuery,
} from '@/store/claimsApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { resetFilters, setActiveAdjuster, setSelectedClaimId } from '@/store/workbenchSlice';

export function App() {
  const dispatch = useAppDispatch();
  const [forceLoginView, setForceLoginView] = useState(false);
  const [adminView, setAdminView] = useState<AdminViewMode>('claims');
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { accessToken, user, adminBackup, recentSeedAdminCredentials } = useAppSelector(
    (state) => state.auth,
  );
  const {
    activeAdjuster,
    selectedClaimId,
    marketFilter,
    lobFilter,
    statusFilter,
    slaAtRiskOnly,
    search,
  } = useAppSelector((state) => state.workbench);

  const { data: bootstrapStatus, isLoading: bootstrapLoading } = useGetBootstrapStatusQuery();

  const isAuthenticated = Boolean(accessToken && user);
  const isAdmin = user?.role === 'ADMIN';
  const effectiveAdjusterFilter = isAdmin ? activeAdjuster : user?.fullName;

  const { data: refData, isSuccess: refSuccess } = useGetReferenceDataQuery(undefined, {
    skip: !isAuthenticated,
  });

  const { data: summary, isLoading: summaryLoading } = useGetWorkbenchSummaryQuery(
    {
      adjuster: effectiveAdjusterFilter,
      marketCode: marketFilter,
    },
    { skip: !isAuthenticated },
  );

  const { data: profileSummary } = useGetWorkbenchSummaryQuery(
    {
      adjuster: isAdmin ? 'ALL' : user?.fullName,
      marketCode: 'ALL',
    },
    { skip: !isAuthenticated },
  );

  const {
    data: queuePage,
    isLoading: queueLoading,
    isFetching: queueFetching,
  } = useGetClaimsQueueQuery(
    {
      marketCode: marketFilter,
      lineOfBusiness: lobFilter,
      status: statusFilter,
      adjuster: effectiveAdjusterFilter,
      slaAtRiskOnly,
      search,
      page: 0,
      size: 50,
    },
    { skip: !isAuthenticated },
  );

  const {
    data: claimDetail,
    isLoading: detailLoading,
    refetch: refetchClaim,
  } = useGetClaimDetailQuery(selectedClaimId ?? 0, {
    skip: !isAuthenticated || selectedClaimId === null,
  });

  const hasPendingAsync = Boolean(
    claimDetail &&
      (claimDetail.documents.some((d) => d.scanStatus === 'SCANNING') ||
        claimDetail.messages.some(
          (m) => m.dispatchStatus === 'QUEUED' || m.dispatchStatus === 'DISPATCHED',
        )),
  );

  useEffect(() => {
    if (!isAuthenticated || !hasPendingAsync || selectedClaimId === null) {
      return;
    }
    const timer = window.setInterval(() => {
      void refetchClaim();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, hasPendingAsync, selectedClaimId, refetchClaim]);

  useEffect(() => {
    if (!isAuthenticated || queueFetching || !queuePage) return;
    const items = queuePage.items;
    if (items.length === 0) {
      if (selectedClaimId !== null) {
        dispatch(setSelectedClaimId(null));
      }
      return;
    }
    if (selectedClaimId === null || !items.some((i) => i.id === selectedClaimId)) {
      dispatch(setSelectedClaimId(items[0].id));
    }
  }, [isAuthenticated, queuePage, queueFetching, selectedClaimId, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(setSelectedClaimId(null));
    dispatch(resetFilters());
    dispatch(setActiveAdjuster('ALL'));
    dispatch(claimsApi.util.resetApiState());
    setAdminView('claims');
    toast.success('Signed out');
  };

  const handleReturnToAdmin = () => {
    dispatch(returnToAdmin());
    dispatch(setSelectedClaimId(null));
    dispatch(resetFilters());
    dispatch(claimsApi.util.invalidateTags(['Summary', 'Claims', 'Claim', 'ReferenceData', 'Adjusters']));
    setAdminView('adjusters');
    toast.success('Returned to Admin Console');
  };

  if (bootstrapLoading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <Skeleton className="h-64 w-full max-w-xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    if (!forceLoginView && (!bootstrapStatus?.initialized || recentSeedAdminCredentials !== null)) {
      return <BootstrapWelcomeScreen onProceedToManualLogin={() => setForceLoginView(true)} />;
    }
    return <LoginScreen />;
  }

  const actorName = user!.fullName;
  const adjustersList = refData?.adjusters ?? [];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopHeaderBar
        user={user!}
        marketsCount={refData?.markets.length ?? 6}
        isConnected={refSuccess}
        adminView={adminView}
        onAdminViewChange={setAdminView}
        onNewClaimClick={() => setNewClaimOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={handleLogout}
      />

      {(user?.impersonatedBy || adminBackup) && (
        <div className="border-b bg-accent/70 px-4 py-2 lg:px-6">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <Alert className="border-0 bg-transparent p-0 flex items-center gap-2">
              <ShieldAlertIcon className="size-4 text-primary" />
              <AlertDescription className="text-xs font-medium text-foreground">
                Admin Impersonation Active: viewing <strong>{user?.fullName}</strong>&apos;s scoped Adjuster Panel (claims owned by other adjusters are blocked by RBAC).
              </AlertDescription>
            </Alert>
            {adminBackup && (
              <Button size="xs" variant="outline" onClick={handleReturnToAdmin}>
                <ArrowLeftIcon data-icon="inline-start" />
                Return to Admin
              </Button>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 lg:p-6">
        {isAdmin && adminView === 'adjusters' ? (
          <AdminAdjustersPanel
            onSwitchedToAdjuster={() => {
              dispatch(setSelectedClaimId(null));
              dispatch(resetFilters());
              setAdminView('claims');
            }}
          />
        ) : (
          <>
            <CaseloadKpiStrip summary={summary} isLoading={summaryLoading} />

            <FilterBar
              markets={refData?.markets ?? []}
              adjusters={adjustersList}
              isAdmin={isAdmin}
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 xl:col-span-4">
                <CaseloadQueue
                  items={queuePage?.items ?? []}
                  totalItems={queuePage?.totalItems ?? 0}
                  selectedClaimId={selectedClaimId}
                  isLoading={queueLoading}
                  onSelectClaim={(id) => dispatch(setSelectedClaimId(id))}
                  onResetFilters={() => dispatch(resetFilters())}
                />
              </div>

              <div className="lg:col-span-7 xl:col-span-8">
                <ClaimDetailPane
                  claim={claimDetail}
                  repairers={refData?.repairers ?? []}
                  adjusters={adjustersList}
                  isAdmin={isAdmin}
                  actorName={actorName}
                  isLoading={detailLoading}
                  onRefresh={() => void refetchClaim()}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {refData && (
        <NewClaimModal
          open={newClaimOpen}
          onOpenChange={setNewClaimOpen}
          policies={refData.policies}
          adjusters={adjustersList}
          isAdmin={isAdmin}
          defaultAdjuster={
            isAdmin
              ? activeAdjuster === 'ALL'
                ? adjustersList[0] ?? 'Sarah Chen'
                : activeAdjuster
              : user!.fullName
          }
          onCreated={(claim) => {
            const hiddenByFilter =
              (isAdmin && activeAdjuster !== 'ALL' && claim.assignedAdjuster !== activeAdjuster) ||
              (marketFilter !== 'ALL' && claim.marketCode !== marketFilter) ||
              (lobFilter !== 'ALL' && claim.lineOfBusiness !== lobFilter) ||
              (statusFilter !== 'ALL' && claim.status !== statusFilter) ||
              slaAtRiskOnly ||
              search.trim().length > 0;
            if (hiddenByFilter) {
              dispatch(resetFilters());
            }
            dispatch(setSelectedClaimId(claim.id));
          }}
        />
      )}

      <ProfileDialog
        key={user!.id}
        open={profileOpen}
        onOpenChange={setProfileOpen}
        user={user!}
        summary={profileSummary}
      />
    </div>
  );
}

export default App;
