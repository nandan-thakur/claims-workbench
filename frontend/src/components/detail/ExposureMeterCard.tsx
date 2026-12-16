import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangleIcon, CheckIcon, PencilIcon, XIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { updateExposureSchema, type UpdateExposureFormValues } from '@/schemas/claimSchemas';
import { extractProblemDetail, useUpdateExposureMutation } from '@/store/claimsApi';
import type { ClaimDetailDto, ProblemDetail } from '@/types/claims';
import { formatCurrency } from '@/utils/formatters';

interface ExposureMeterCardProps {
  claim: ClaimDetailDto;
  actorName: string;
  onConflict: (problem: ProblemDetail) => void;
}

export function ExposureMeterCard({ claim, actorName, onConflict }: ExposureMeterCardProps) {
  const [editing, setEditing] = useState(false);
  const [updateExposure, { isLoading }] = useUpdateExposureMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateExposureFormValues>({
    resolver: zodResolver(updateExposureSchema),
    defaultValues: {
      grossReserve: claim.grossReserve,
      paidToDate: claim.paidToDate,
      deductibleApplied: claim.deductibleApplied,
      reason: '',
    },
  });

  useEffect(() => {
    reset({
      grossReserve: claim.grossReserve,
      paidToDate: claim.paidToDate,
      deductibleApplied: claim.deductibleApplied,
      reason: '',
    });
  }, [claim.id, claim.version, claim.grossReserve, claim.paidToDate, claim.deductibleApplied, reset]);

  const limit = claim.policy.coverageLimit;
  const utilizationPct = limit > 0 ? Math.min(100, Math.round((claim.grossReserve / limit) * 100)) : 0;

  const onSubmit = async (values: UpdateExposureFormValues) => {
    try {
      await updateExposure({
        claimId: claim.id,
        grossReserve: values.grossReserve,
        paidToDate: values.paidToDate,
        deductibleApplied: values.deductibleApplied,
        reason: values.reason,
        actor: actorName,
        version: claim.version,
      }).unwrap();
      toast.success('Liability exposure updated');
      setEditing(false);
    } catch (err) {
      const problem = extractProblemDetail(err);
      if (problem?.status === 409) {
        onConflict(problem);
        return;
      }
      toast.error(problem?.detail ?? 'Failed to update liability exposure');
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Liability Exposure &amp; Policy Guardrail</CardTitle>
          <CardDescription>
            Policy limit {formatCurrency(limit, claim.currency)} · Net USD equivalent{' '}
            <span className="font-mono font-medium text-foreground">
              {formatCurrency(claim.netExposureUsd, 'USD')}
            </span>
          </CardDescription>
        </div>
        {!editing && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <PencilIcon data-icon="inline-start" />
            Adjust Reserve
          </Button>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {claim.overLimitWarning && (
          <Alert variant="destructive">
            <AlertTriangleIcon />
            <AlertTitle>Reserve Exceeds Policy Coverage Limit</AlertTitle>
            <AlertDescription>
              Gross reserve ({formatCurrency(claim.grossReserve, claim.currency)}) exceeds coverage
              limit ({formatCurrency(limit, claim.currency)}) by{' '}
              <span className="font-mono font-semibold">
                {formatCurrency(Math.abs(claim.coverageRemaining), claim.currency)}
              </span>
              . Supervisor review or total-loss evaluation required.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border bg-muted/30 p-2.5">
            <div className="text-xs text-muted-foreground">Gross Reserve</div>
            <div className="text-base font-semibold font-mono tabular-nums">
              {formatCurrency(claim.grossReserve, claim.currency)}
            </div>
          </div>
          <div className="rounded-md border bg-muted/30 p-2.5">
            <div className="text-xs text-muted-foreground">Paid to Date</div>
            <div className="text-base font-semibold font-mono tabular-nums">
              {formatCurrency(claim.paidToDate, claim.currency)}
            </div>
          </div>
          <div className="rounded-md border bg-muted/30 p-2.5">
            <div className="text-xs text-muted-foreground">Deductible</div>
            <div className="text-base font-semibold font-mono tabular-nums">
              {formatCurrency(claim.deductibleApplied, claim.currency)}
            </div>
          </div>
          <div className="rounded-md border bg-accent/60 p-2.5">
            <div className="text-xs text-muted-foreground">Net Outstanding</div>
            <div className="text-base font-semibold font-mono tabular-nums text-primary">
              {formatCurrency(claim.netOutstandingExposure, claim.currency)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Limit Utilization ({utilizationPct}%)</span>
            <span className="font-mono tabular-nums">
              Remaining: {formatCurrency(claim.coverageRemaining, claim.currency)}
            </span>
          </div>
          <Progress value={utilizationPct} />
        </div>

        {editing && (
          <form onSubmit={handleSubmit(onSubmit)} className="rounded-lg border bg-muted/20 p-3.5">
            <FieldGroup>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field data-invalid={!!errors.grossReserve}>
                  <FieldLabel htmlFor="grossReserve">Gross Reserve ({claim.currency})</FieldLabel>
                  <Input
                    id="grossReserve"
                    type="number"
                    step="0.01"
                    aria-invalid={!!errors.grossReserve}
                    {...register('grossReserve', { valueAsNumber: true })}
                  />
                  {errors.grossReserve && <FieldError>{errors.grossReserve.message}</FieldError>}
                </Field>

                <Field data-invalid={!!errors.paidToDate}>
                  <FieldLabel htmlFor="paidToDate">Paid to Date</FieldLabel>
                  <Input
                    id="paidToDate"
                    type="number"
                    step="0.01"
                    aria-invalid={!!errors.paidToDate}
                    {...register('paidToDate', { valueAsNumber: true })}
                  />
                  {errors.paidToDate && <FieldError>{errors.paidToDate.message}</FieldError>}
                </Field>

                <Field data-invalid={!!errors.deductibleApplied}>
                  <FieldLabel htmlFor="deductibleApplied">Deductible Applied</FieldLabel>
                  <Input
                    id="deductibleApplied"
                    type="number"
                    step="0.01"
                    aria-invalid={!!errors.deductibleApplied}
                    {...register('deductibleApplied', { valueAsNumber: true })}
                  />
                  {errors.deductibleApplied && (
                    <FieldError>{errors.deductibleApplied.message}</FieldError>
                  )}
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="exposureReason">Adjustment Note (Optional)</FieldLabel>
                <Input
                  id="exposureReason"
                  placeholder="e.g., Updated OEM repair supplement received"
                  {...register('reason')}
                />
              </Field>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    reset();
                    setEditing(false);
                  }}
                >
                  <XIcon data-icon="inline-start" />
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isLoading}>
                  {isLoading ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
                  Save Reserve
                </Button>
              </div>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
