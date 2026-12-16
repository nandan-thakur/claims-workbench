import { useEffect, useState } from 'react';
import { ClaimDetailPane } from '@/components/detail/ClaimDetailPane';
import { NewClaimModal } from '@/components/detail/NewClaimModal';
import { CaseloadKpiStrip } from '@/components/layout/CaseloadKpiStrip';
import { TopHeaderBar } from '@/components/layout/TopHeaderBar';
import { CaseloadQueue } from '@/components/queue/CaseloadQueue';
import { FilterBar } from '@/components/queue/FilterBar';
import {
  useGetClaimDetailQuery,
  useGetClaimsQueueQuery,
  useGetReferenceDataQuery,
  useGetWorkbenchSummaryQuery,
} from '@/store/claimsApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { resetFilters, setSelectedClaimId } from '@/store/workbenchSlice';

export function App() {
  const dispatch = useAppDispatch();
  const [newClaimOpen, setNewClaimOpen] = useState(false);

  const {
    activeAdjuster,
    selectedClaimId,
    marketFilter,
    lobFilter,
    statusFilter,
    slaAtRiskOnly,
    search,
  } = useAppSelector((state) => state.workbench);

  const { data: refData, isSuccess: refSuccess } = useGetReferenceDataQuery();

  const { data: summary, isLoading: summaryLoading } = useGetWorkbenchSummaryQuery({
    adjuster: activeAdjuster,
    marketCode: marketFilter,
  });

  const {
    data: queuePage,
    isLoading: queueLoading,
    isFetching: queueFetching,
  } = useGetClaimsQueueQuery({
    marketCode: marketFilter,
    lineOfBusiness: lobFilter,
    status: statusFilter,
    adjuster: activeAdjuster,
    slaAtRiskOnly,
    search,
    page: 0,
    size: 50,
  });

  const {
    data: claimDetail,
    isLoading: detailLoading,
    refetch: refetchClaim,
  } = useGetClaimDetailQuery(selectedClaimId ?? 0, {
    skip: selectedClaimId === null,
  });

  const hasPendingAsync = Boolean(
    claimDetail &&
      (claimDetail.documents.some((d) => d.scanStatus === 'SCANNING') ||
        claimDetail.messages.some(
          (m) => m.dispatchStatus === 'QUEUED' || m.dispatchStatus === 'DISPATCHED',
        )),
  );

  useEffect(() => {
    if (!hasPendingAsync || selectedClaimId === null) {
      return;
    }
    const timer = window.setInterval(() => {
      void refetchClaim();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasPendingAsync, selectedClaimId, refetchClaim]);

  useEffect(() => {
    if (queueFetching) return;
    const items = queuePage?.items ?? [];
    if (items.length === 0) return;
    if (
      selectedClaimId === null ||
      (!items.some((i) => i.id === selectedClaimId) && claimDetail?.id !== selectedClaimId)
    ) {
      dispatch(setSelectedClaimId(items[0].id));
    }
  }, [queuePage, queueFetching, selectedClaimId, claimDetail?.id, dispatch]);

  const actorName = activeAdjuster === 'ALL' ? 'Sarah Chen' : activeAdjuster;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopHeaderBar
        adjusters={refData?.adjusters ?? ['Sarah Chen', 'Marcus Vance']}
        marketsCount={refData?.markets.length ?? 6}
        isConnected={refSuccess}
        onNewClaimClick={() => setNewClaimOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 lg:p-6">
        <CaseloadKpiStrip summary={summary} isLoading={summaryLoading} />

        <FilterBar markets={refData?.markets ?? []} />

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
              actorName={actorName}
              isLoading={detailLoading}
              onRefresh={() => void refetchClaim()}
            />
          </div>
        </div>
      </main>

      {refData && (
        <NewClaimModal
          open={newClaimOpen}
          onOpenChange={setNewClaimOpen}
          policies={refData.policies}
          defaultAdjuster={activeAdjuster}
          onCreated={(id) => dispatch(setSelectedClaimId(id))}
        />
      )}
    </div>
  );
}

export default App;
