import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckIcon, KeyRoundIcon, ShieldAlertIcon, UserIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { changePasswordSchema, type ChangePasswordFormValues } from '@/schemas/authSchemas';
import { extractProblemDetail, useChangePasswordMutation } from '@/store/claimsApi';
import type { UserProfileDto, WorkbenchSummaryDto } from '@/types/claims';
import { formatCurrency } from '@/utils/formatters';

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserProfileDto;
  summary?: WorkbenchSummaryDto;
}

export function ProfileDialog({ open, onOpenChange, user, summary }: ProfileDialogProps) {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [changePassword, { isLoading }] = useChangePasswordMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const initials = user.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const onSubmitPassword = async (values: ChangePasswordFormValues) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      toast.success('Password updated');
      reset();
      setShowPasswordForm(false);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to update password');
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
      setShowPasswordForm(false);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>User Profile &amp; Access Scope</DialogTitle>
          <DialogDescription>
            Active session identity, RBAC permissions, and assigned market scope.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {user.impersonatedBy && (
            <Alert>
              <ShieldAlertIcon />
              <AlertTitle>Admin Impersonation Session</AlertTitle>
              <AlertDescription>
                Signed in as <strong>{user.fullName}</strong> via Admin user{' '}
                <span className="font-mono">{user.impersonatedBy}</span>.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center gap-3.5 rounded-lg border bg-muted/30 p-3.5">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-sm">
              {initials || <UserIcon className="size-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-base truncate">{user.fullName}</span>
                <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                  {user.role}
                </Badge>
              </div>
              <div className="font-mono text-xs text-muted-foreground truncate">
                @{user.username} · {user.email}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Assigned Markets</span>
            <div className="flex flex-wrap gap-1.5">
              {user.assignedMarkets.map((m) => (
                <Badge key={m} variant="outline" className="font-mono">
                  {m}
                </Badge>
              ))}
            </div>
          </div>

          {summary && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {user.role === 'ADMIN'
                  ? 'Platform-Wide Caseload Overview (All Adjusters & Markets)'
                  : 'My Caseload Overview (All Assigned Markets)'}
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-md border p-2.5">
                  <div className="text-[11px] text-muted-foreground">Open Claims</div>
                  <div className="font-mono text-base font-semibold tabular-nums">
                    {summary.openClaimsCount}
                  </div>
                </div>
                <div className="rounded-md border p-2.5">
                  <div className="text-[11px] text-muted-foreground">SLA Breached</div>
                  <div className="font-mono text-base font-semibold tabular-nums text-destructive">
                    {summary.slaBreachedCount}
                  </div>
                </div>
                <div className="rounded-md border p-2.5">
                  <div className="text-[11px] text-muted-foreground">Net Exposure</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    {formatCurrency(summary.totalNetExposureUsd, 'USD')}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Separator />

          {!showPasswordForm ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                Credentials are secured with BCrypt hashing.
              </span>
              <Button variant="outline" size="sm" onClick={() => setShowPasswordForm(true)}>
                <KeyRoundIcon data-icon="inline-start" />
                Change Password
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmitPassword)} className="flex flex-col gap-3">
              <FieldGroup>
                <Field data-invalid={!!errors.currentPassword}>
                  <FieldLabel htmlFor="currentPassword">Current Password</FieldLabel>
                  <Input
                    id="currentPassword"
                    type="password"
                    aria-invalid={!!errors.currentPassword}
                    {...register('currentPassword')}
                  />
                  {errors.currentPassword && (
                    <FieldError>{errors.currentPassword.message}</FieldError>
                  )}
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field data-invalid={!!errors.newPassword}>
                    <FieldLabel htmlFor="newPassword">New Password</FieldLabel>
                    <Input
                      id="newPassword"
                      type="password"
                      aria-invalid={!!errors.newPassword}
                      {...register('newPassword')}
                    />
                    {errors.newPassword && <FieldError>{errors.newPassword.message}</FieldError>}
                  </Field>
                  <Field data-invalid={!!errors.confirmPassword}>
                    <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
                    <Input
                      id="confirmPassword"
                      type="password"
                      aria-invalid={!!errors.confirmPassword}
                      {...register('confirmPassword')}
                    />
                    {errors.confirmPassword && (
                      <FieldError>{errors.confirmPassword.message}</FieldError>
                    )}
                  </Field>
                </div>
              </FieldGroup>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    reset();
                    setShowPasswordForm(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isLoading}>
                  {isLoading ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <CheckIcon data-icon="inline-start" />
                  )}
                  Update Password
                </Button>
              </div>
            </form>
          )}
        </div>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
