import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckIcon,
  CopyIcon,
  KeyRoundIcon,
  LogInIcon,
  PlusIcon,
  ShieldCheckIcon,
  UserPlusIcon,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { createAdjusterSchema, type CreateAdjusterFormValues } from '@/schemas/authSchemas';
import { startImpersonation } from '@/store/authSlice';
import {
  claimsApi,
  extractProblemDetail,
  useCreateAdjusterMutation,
  useGetAdminAdjustersQuery,
  useImpersonateAdjusterMutation,
  useResetAdjusterPasswordMutation,
} from '@/store/claimsApi';
import { resetFilters, setSelectedClaimId } from '@/store/workbenchSlice';
import { useAppDispatch } from '@/store/hooks';
import type { IssuedCredentialDto } from '@/types/claims';
import { formatCurrency } from '@/utils/formatters';

interface AdminAdjustersPanelProps {
  onSwitchedToAdjuster: () => void;
}

export function AdminAdjustersPanel({ onSwitchedToAdjuster }: AdminAdjustersPanelProps) {
  const dispatch = useAppDispatch();
  const [createOpen, setCreateOpen] = useState(false);
  const [issuedCreds, setIssuedCreds] = useState<IssuedCredentialDto | null>(null);
  const [copiedBundle, setCopiedBundle] = useState(false);

  const { data: adjusters, isLoading } = useGetAdminAdjustersQuery();
  const [createAdjuster, { isLoading: isCreating }] = useCreateAdjusterMutation();
  const [resetPassword, { isLoading: isResetting }] = useResetAdjusterPasswordMutation();
  const [impersonate, { isLoading: isImpersonating }] = useImpersonateAdjusterMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAdjusterFormValues>({
    resolver: zodResolver(createAdjusterSchema),
    defaultValues: {
      username: '',
      email: '',
      fullName: '',
      assignedMarkets: 'UK,US,DE,SG,AU,JP',
    },
  });

  const onCreateSubmit = async (values: CreateAdjusterFormValues) => {
    try {
      const creds = await createAdjuster(values).unwrap();
      setCreateOpen(false);
      reset();
      setIssuedCreds(creds);
      toast.success(`Created adjuster ${creds.fullName}`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to create adjuster');
    }
  };

  const handleResetAndShare = async (userId: number) => {
    try {
      const creds = await resetPassword(userId).unwrap();
      setIssuedCreds(creds);
      toast.success(`Issued fresh credentials for ${creds.fullName}`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to reset adjuster password');
    }
  };

  const handleImpersonate = async (userId: number) => {
    try {
      const auth = await impersonate(userId).unwrap();
      dispatch(setSelectedClaimId(null));
      dispatch(resetFilters());
      dispatch(startImpersonation(auth));
      dispatch(claimsApi.util.resetApiState());
      toast.success(`Switched to ${auth.user.fullName}'s Adjuster Panel`);
      onSwitchedToAdjuster();
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to switch into adjuster session');
    }
  };

  const handleCopyBundle = async () => {
    if (!issuedCreds) return;
    const bundle = [
      `ProtectYou Claims Workbench — Adjuster Credentials (${issuedCreds.fullName})`,
      `Role: ${issuedCreds.role}`,
      `Username: ${issuedCreds.username}`,
      `Email: ${issuedCreds.email}`,
      `Temporary Password: ${issuedCreds.temporaryPassword}`,
      `Login URL: ${window.location.origin}`,
    ].join('\n');
    await navigator.clipboard.writeText(bundle);
    setCopiedBundle(true);
    toast.success('Reviewer credential bundle copied');
    window.setTimeout(() => setCopiedBundle(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="size-4 text-primary" />
            <h1 className="text-lg font-semibold">Adjuster Accounts &amp; Reviewer Access</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Inspect active adjusters, switch directly into an adjuster&apos;s scoped panel, or generate one-time credentials to share with panel reviewers.
          </p>
        </div>

        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          Create Adjuster
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(adjusters ?? []).map((adj) => (
            <Card key={adj.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle>{adj.fullName}</CardTitle>
                    <CardDescription className="font-mono text-xs">
                      @{adj.username} · {adj.email}
                    </CardDescription>
                  </div>
                  <Badge variant={adj.active ? 'outline' : 'secondary'}>
                    {adj.active ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-md border bg-muted/30 p-2.5">
                    <div className="text-[11px] text-muted-foreground">Open Claims</div>
                    <div className="font-mono text-lg font-semibold tabular-nums">
                      {adj.openClaimsCount}
                    </div>
                  </div>
                  <div className="rounded-md border bg-muted/30 p-2.5">
                    <div className="text-[11px] text-muted-foreground">SLA Breached</div>
                    <div className="font-mono text-lg font-semibold tabular-nums text-destructive">
                      {adj.slaBreachedCount}
                    </div>
                  </div>
                  <div className="rounded-md border bg-muted/30 p-2.5">
                    <div className="text-[11px] text-muted-foreground">Net Exposure</div>
                    <div className="font-mono text-sm font-semibold tabular-nums">
                      {formatCurrency(adj.totalNetExposureUsd, 'USD')}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Markets:</span>
                  {adj.assignedMarkets.map((m) => (
                    <Badge key={m} variant="secondary" className="font-mono text-[10px]">
                      {m}
                    </Badge>
                  ))}
                </div>
              </CardContent>

              <CardFooter className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isResetting}
                  onClick={() => void handleResetAndShare(adj.id)}
                >
                  <KeyRoundIcon data-icon="inline-start" />
                  Issue / Share Credentials
                </Button>

                <Button
                  size="sm"
                  disabled={isImpersonating}
                  onClick={() => void handleImpersonate(adj.id)}
                >
                  <LogInIcon data-icon="inline-start" />
                  Log In as Adjuster
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Claims Adjuster Account</DialogTitle>
            <DialogDescription>
              Provisions a new BCrypt-secured Adjuster account and generates a one-time shareable password.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onCreateSubmit)} className="flex flex-col gap-3">
            <FieldGroup>
              <Field data-invalid={!!errors.fullName}>
                <FieldLabel htmlFor="adjFullName">Full Name</FieldLabel>
                <Input
                  id="adjFullName"
                  placeholder="Alex Rivera"
                  aria-invalid={!!errors.fullName}
                  {...register('fullName')}
                />
                {errors.fullName && <FieldError>{errors.fullName.message}</FieldError>}
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field data-invalid={!!errors.username}>
                  <FieldLabel htmlFor="adjUsername">Username</FieldLabel>
                  <Input
                    id="adjUsername"
                    placeholder="alex.rivera"
                    aria-invalid={!!errors.username}
                    {...register('username')}
                  />
                  {errors.username && <FieldError>{errors.username.message}</FieldError>}
                </Field>

                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="adjEmail">Email</FieldLabel>
                  <Input
                    id="adjEmail"
                    type="email"
                    placeholder="alex.rivera@protectyou.com"
                    aria-invalid={!!errors.email}
                    {...register('email')}
                  />
                  {errors.email && <FieldError>{errors.email.message}</FieldError>}
                </Field>
              </div>

              <Field data-invalid={!!errors.assignedMarkets}>
                <FieldLabel htmlFor="adjMarkets">Assigned Markets (CSV)</FieldLabel>
                <Input
                  id="adjMarkets"
                  placeholder="UK,US,DE,SG,AU,JP"
                  aria-invalid={!!errors.assignedMarkets}
                  {...register('assignedMarkets')}
                />
                {errors.assignedMarkets && (
                  <FieldError>{errors.assignedMarkets.message}</FieldError>
                )}
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <UserPlusIcon data-icon="inline-start" />
                )}
                Create &amp; Issue Credentials
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={issuedCreds !== null}
        onOpenChange={(open) => {
          if (!open) setIssuedCreds(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Shareable Adjuster Credentials</DialogTitle>
            <DialogDescription>
              Copy and share this one-time credential bundle with a reviewer or the adjuster.
            </DialogDescription>
          </DialogHeader>

          {issuedCreds && (
            <div className="flex flex-col gap-3">
              <Alert>
                <KeyRoundIcon />
                <AlertTitle>One-Time Password Display</AlertTitle>
                <AlertDescription>
                  The password below is stored only as a BCrypt hash and cannot be viewed again after closing this dialog.
                </AlertDescription>
              </Alert>

              <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Name / Role:</span>
                  <span className="font-medium">
                    {issuedCreds.fullName} ({issuedCreds.role})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Username:</span>
                  <span className="font-mono font-semibold">{issuedCreds.username}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Email:</span>
                  <span className="font-mono">{issuedCreds.email}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Temporary Password:</span>
                  <span className="font-mono font-semibold text-primary">
                    {issuedCreds.temporaryPassword}
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => void handleCopyBundle()}>
              {copiedBundle ? (
                <CheckIcon data-icon="inline-start" />
              ) : (
                <CopyIcon data-icon="inline-start" />
              )}
              {copiedBundle ? 'Copied Bundle' : 'Copy Credential Bundle'}
            </Button>
            <Button onClick={() => setIssuedCreds(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
