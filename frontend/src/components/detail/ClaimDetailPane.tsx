import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalendarIcon,
  FileTextIcon,
  HistoryIcon,
  MapPinIcon,
  MessageSquareIcon,
  RefreshCwIcon,
  ShieldIcon,
  UserIcon,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { statusTransitionSchema, type StatusTransitionFormValues } from '@/schemas/claimSchemas';
import {
  extractProblemDetail,
  useReassignClaimAdjusterMutation,
  useUpdateClaimStatusMutation,
} from '@/store/claimsApi';
import type { ClaimDetailDto, ClaimStatus, ProblemDetail, RepairerDto } from '@/types/claims';
import { formatCurrency, formatDateTime, formatSlaCountdown, formatStatusLabel } from '@/utils/formatters';
import { DocumentsTab } from './DocumentsTab';
import { ExposureMeterCard } from './ExposureMeterCard';
import { RepairerCommsTab } from './RepairerCommsTab';
import { TimelineAuditTab } from './TimelineAuditTab';

interface ClaimDetailPaneProps {
  claim?: ClaimDetailDto;
  repairers: RepairerDto[];
  adjusters?: string[];
  isAdmin?: boolean;
  actorName: string;
  isLoading: boolean;
  onRefresh: () => void;
}

export function ClaimDetailPane({
  claim,
  repairers,
  adjusters = [],
  isAdmin = false,
  actorName,
  isLoading,
  onRefresh,
}: ClaimDetailPaneProps) {
  const [conflictProblem, setConflictProblem] = useState<ProblemDetail | null>(null);
  const [pendingTargetStatus, setPendingTargetStatus] = useState<ClaimStatus | null>(null);

  const [updateStatus, { isLoading: isTransitioning }] = useUpdateClaimStatusMutation();
  const [reassignAdjuster, { isLoading: isReassigning }] = useReassignClaimAdjusterMutation();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<StatusTransitionFormValues>({
    resolver: zodResolver(statusTransitionSchema),
    defaultValues: { reason: '' },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-5">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center rounded-lg border bg-card p-8">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldIcon />
            </EmptyMedia>
            <EmptyTitle>Select a claim from the caseload queue</EmptyTitle>
            <EmptyDescription>
              Choose any claim on the left to review liability exposure, audit history, evidence, and repairer communications.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  const requiresReason =
    pendingTargetStatus === 'REJECTED' ||
    (claim.status === 'CLOSED' && pendingTargetStatus === 'UNDER_REVIEW');

  const openTransitionDialog = (target: ClaimStatus) => {
    reset({ reason: '' });
    setPendingTargetStatus(target);
  };

  const handleReassignAdjuster = async (nextAdjuster: string | null) => {
    if (!nextAdjuster || nextAdjuster === claim.assignedAdjuster) return;
    try {
      await reassignAdjuster({
        claimId: claim.id,
        assignedAdjuster: nextAdjuster,
        version: claim.version,
      }).unwrap();
      toast.success(`Reassigned claim to ${nextAdjuster}`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      if (problem?.status === 409) {
        setConflictProblem(problem);
        return;
      }
      toast.error(problem?.detail ?? 'Failed to reassign adjuster');
    }
  };

  const handleConfirmTransition = async (values: StatusTransitionFormValues) => {
    if (!pendingTargetStatus) return;
    if (requiresReason && (!values.reason || !values.reason.trim())) {
      setError('reason', {
        message: 'A reason is required for rejecting or reopening a closed claim',
      });
      return;
    }

    try {
      await updateStatus({
        claimId: claim.id,
        targetStatus: pendingTargetStatus,
        reason: values.reason,
        actor: actorName,
        version: claim.version,
      }).unwrap();
      toast.success(`Claim moved to ${formatStatusLabel(pendingTargetStatus)}`);
      setConflictProblem(null);
      setPendingTargetStatus(null);
    } catch (err) {
      const problem = extractProblemDetail(err);
      if (problem?.status === 409) {
        setPendingTargetStatus(null);
        setConflictProblem(problem);
        return;
      }
      toast.error(problem?.detail ?? 'Failed to transition claim status');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {conflictProblem && (
        <Alert variant="destructive">
          <AlertTriangleIcon />
          <AlertTitle>Stale Claim Version Conflict (HTTP 409)</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {conflictProblem.detail ??
                'Another adjuster modified this claim while you had it open.'}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setConflictProblem(null);
                onRefresh();
              }}
            >
              <RefreshCwIcon data-icon="inline-start" />
              Refresh Latest Claim
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-lg font-semibold tracking-tight">
                  {claim.claimNumber}
                </h1>
                <Badge variant="outline" className="font-mono">
                  {claim.marketCode} · {claim.lineOfBusiness}
                </Badge>
                <Badge variant="secondary">{formatStatusLabel(claim.status)}</Badge>
                <Badge variant="outline" className="font-mono text-[11px]">
                  v{claim.version}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <UserIcon className="size-3.5" />
                  Adjuster: <strong className="font-medium text-foreground">{claim.assignedAdjuster}</strong>
                </span>
                <span className="flex items-center gap-1">
                  <MapPinIcon className="size-3.5" />
                  {claim.incidentLocation}
                </span>
                <span className="flex items-center gap-1">
                  <CalendarIcon className="size-3.5" />
                  Incident {claim.incidentDate}
                </span>
                <span
                  className={cn(
                    'font-mono',
                    claim.slaBreached ? 'font-semibold text-destructive' : '',
                  )}
                >
                  SLA: {formatSlaCountdown(claim.slaDueAt, claim.slaBreached)}
                </span>
              </div>
            </div>

            {claim.allowedNextStatuses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {claim.allowedNextStatuses.map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    size="sm"
                    variant={nextStatus === 'REJECTED' ? 'destructive' : 'default'}
                    onClick={() => openTransitionDialog(nextStatus)}
                  >
                    <ArrowRightIcon data-icon="inline-start" />
                    {formatStatusLabel(nextStatus)}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview &amp; Exposure</TabsTrigger>
          <TabsTrigger value="timeline" className="gap-1.5">
            <HistoryIcon />
            Audit Timeline
            <Badge variant="secondary" className="ml-1 font-mono text-[10px]">
              {claim.events.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-1.5">
            <FileTextIcon />
            Documents
            <Badge variant="secondary" className="ml-1 font-mono text-[10px]">
              {claim.documents.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="repairer" className="gap-1.5">
            <MessageSquareIcon />
            Repairer Comms
            <Badge variant="secondary" className="ml-1 font-mono text-[10px]">
              {claim.messages.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="flex flex-col gap-4 pt-2">
          <ExposureMeterCard
            claim={claim}
            actorName={actorName}
            onConflict={(p) => setConflictProblem(p)}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Incident Summary</CardTitle>
                <CardDescription>
                  Reported {formatDateTime(claim.reportedAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm leading-relaxed">{claim.incidentSummary}</p>
                <Separator />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Claimant</span>
                    <div className="font-medium">{claim.claimant.fullName}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Preferred Contact</span>
                    <div className="font-medium">{claim.claimant.preferredContact}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Email</span>
                    <div className="font-mono">{claim.claimant.email}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Phone</span>
                    <div className="font-mono">{claim.claimant.phone ?? '—'}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Policy Coverage Context</CardTitle>
                <CardDescription className="font-mono">{claim.policy.policyNumber}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Policyholder</span>
                  <div className="font-medium text-sm">{claim.policy.holderName}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Policy Status</span>
                  <div>
                    <Badge variant="outline">{claim.policy.status}</Badge>
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">Coverage Limit</span>
                  <div className="font-mono text-sm font-semibold">
                    {formatCurrency(claim.policy.coverageLimit, claim.currency)}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">Policy Deductible</span>
                  <div className="font-mono text-sm font-semibold">
                    {formatCurrency(claim.policy.deductible, claim.currency)}
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-muted-foreground">Partner Repairer</span>
                    <div className="font-medium text-sm">
                      {claim.assignedRepairer
                        ? `${claim.assignedRepairer.name} (${claim.assignedRepairer.specialty})`
                        : 'Unassigned — assign in Repairer Comms tab'}
                    </div>
                  </div>
                  {isAdmin && adjusters.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="text-muted-foreground">Reassign Adjuster</span>
                      <Select
                        value={claim.assignedAdjuster}
                        disabled={isReassigning}
                        onValueChange={(val) => void handleReassignAdjuster(val)}
                      >
                        <SelectTrigger size="sm" aria-label="Reassign adjuster" className="w-[180px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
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
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="pt-2">
          <TimelineAuditTab events={claim.events} />
        </TabsContent>

        <TabsContent value="documents" className="pt-2">
          <DocumentsTab
            claimId={claim.id}
            documents={claim.documents}
            actorName={actorName}
          />
        </TabsContent>

        <TabsContent value="repairer" className="pt-2">
          <RepairerCommsTab
            claim={claim}
            repairers={repairers}
            actorName={actorName}
            onConflict={(p) => setConflictProblem(p)}
          />
        </TabsContent>
      </Tabs>

      <Dialog
        open={pendingTargetStatus !== null}
        onOpenChange={(open) => {
          if (!open) setPendingTargetStatus(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Transition Claim to {pendingTargetStatus ? formatStatusLabel(pendingTargetStatus) : ''}
            </DialogTitle>
            <DialogDescription>
              {requiresReason
                ? 'A clear business reason is required for this transition and will be recorded in the immutable audit log.'
                : 'Optionally add an audit note describing why this claim is advancing.'}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(handleConfirmTransition)}
            className="flex flex-col gap-3"
          >
            <FieldGroup>
              <Field data-invalid={!!errors.reason}>
                <FieldLabel htmlFor="transitionReason">
                  {requiresReason ? 'Reason (Required)' : 'Audit Note (Optional)'}
                </FieldLabel>
                <Textarea
                  id="transitionReason"
                  rows={3}
                  placeholder="Enter transition rationale..."
                  aria-invalid={!!errors.reason}
                  {...register('reason')}
                />
                {errors.reason && <FieldError>{errors.reason.message}</FieldError>}
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingTargetStatus(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={pendingTargetStatus === 'REJECTED' ? 'destructive' : 'default'}
                disabled={isTransitioning}
              >
                {isTransitioning && <Spinner data-icon="inline-start" />}
                Confirm Transition
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
