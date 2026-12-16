import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { createClaimSchema, type CreateClaimFormValues } from '@/schemas/claimSchemas';
import { extractProblemDetail, useCreateClaimMutation } from '@/store/claimsApi';
import type { ClaimDetailDto, PolicySummaryDto } from '@/types/claims';

interface NewClaimModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policies: PolicySummaryDto[];
  adjusters: string[];
  isAdmin: boolean;
  defaultAdjuster: string;
  onCreated: (claim: ClaimDetailDto) => void;
}

export function NewClaimModal({
  open,
  onOpenChange,
  policies,
  adjusters,
  isAdmin,
  defaultAdjuster,
  onCreated,
}: NewClaimModalProps) {
  const [defaultIncidentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [createClaim, { isLoading }] = useCreateClaimMutation();

  const effectiveDefaultAdjuster =
    defaultAdjuster === 'ALL' ? (adjusters[0] ?? 'Sarah Chen') : defaultAdjuster;

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateClaimFormValues>({
    resolver: zodResolver(createClaimSchema),
    defaultValues: {
      policyId: policies[0]?.id ?? 1,
      claimantName: '',
      claimantEmail: '',
      claimantPhone: '',
      incidentDate: defaultIncidentDate,
      incidentLocation: '',
      incidentSummary: '',
      priority: 'MEDIUM',
      initialReserve: 2500,
      assignedAdjuster: effectiveDefaultAdjuster,
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      policyId: policies[0]?.id ?? 1,
      claimantName: '',
      claimantEmail: '',
      claimantPhone: '',
      incidentDate: defaultIncidentDate,
      incidentLocation: '',
      incidentSummary: '',
      priority: 'MEDIUM',
      initialReserve: 2500,
      assignedAdjuster: effectiveDefaultAdjuster,
    });
  }, [open, policies, defaultIncidentDate, effectiveDefaultAdjuster, reset]);

  const onSubmit = async (values: CreateClaimFormValues) => {
    try {
      const created = await createClaim(values).unwrap();
      toast.success(`Registered ${created.claimNumber}`);
      reset();
      onOpenChange(false);
      onCreated(created);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to register FNOL claim');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Register First Notice of Loss (FNOL)</DialogTitle>
          <DialogDescription>
            Creates a new claim under the selected policy, initializes SLA targets for the market, and logs the initial reserve.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field data-invalid={!!errors.policyId}>
                <FieldLabel>Policy</FieldLabel>
                <Controller
                  control={control}
                  name="policyId"
                  render={({ field }) => (
                    <Select
                      value={field.value ? String(field.value) : ''}
                      onValueChange={(val) => {
                        if (val) field.onChange(Number(val));
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue>
                          {(val: string) => {
                            const match = policies.find((p) => String(p.id) === val);
                            return match
                              ? `${match.policyNumber} (${match.marketCode} · ${match.lineOfBusiness})`
                              : 'Select policy';
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {policies.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.policyNumber} ({p.marketCode} · {p.lineOfBusiness})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.policyId && <FieldError>{errors.policyId.message}</FieldError>}
              </Field>

              <Field data-invalid={!!errors.priority}>
                <FieldLabel>Priority</FieldLabel>
                <Controller
                  control={control}
                  name="priority"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                          <SelectItem value="HIGH">HIGH</SelectItem>
                          <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                          <SelectItem value="LOW">LOW</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.priority && <FieldError>{errors.priority.message}</FieldError>}
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field data-invalid={!!errors.claimantName}>
                <FieldLabel htmlFor="claimantName">Claimant Full Name</FieldLabel>
                <Input
                  id="claimantName"
                  placeholder="Jane Doe"
                  aria-invalid={!!errors.claimantName}
                  {...register('claimantName')}
                />
                {errors.claimantName && <FieldError>{errors.claimantName.message}</FieldError>}
              </Field>

              <Field data-invalid={!!errors.claimantEmail}>
                <FieldLabel htmlFor="claimantEmail">Claimant Email</FieldLabel>
                <Input
                  id="claimantEmail"
                  type="email"
                  placeholder="jane.doe@example.com"
                  aria-invalid={!!errors.claimantEmail}
                  {...register('claimantEmail')}
                />
                {errors.claimantEmail && <FieldError>{errors.claimantEmail.message}</FieldError>}
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field data-invalid={!!errors.incidentDate}>
                <FieldLabel htmlFor="incidentDate">Incident Date</FieldLabel>
                <Input
                  id="incidentDate"
                  type="date"
                  aria-invalid={!!errors.incidentDate}
                  {...register('incidentDate')}
                />
                {errors.incidentDate && <FieldError>{errors.incidentDate.message}</FieldError>}
              </Field>

              <Field data-invalid={!!errors.initialReserve}>
                <FieldLabel htmlFor="initialReserve">Initial Reserve</FieldLabel>
                <Input
                  id="initialReserve"
                  type="number"
                  step="0.01"
                  aria-invalid={!!errors.initialReserve}
                  {...register('initialReserve', { valueAsNumber: true })}
                />
                {errors.initialReserve && <FieldError>{errors.initialReserve.message}</FieldError>}
              </Field>

              <Field data-invalid={!!errors.assignedAdjuster}>
                <FieldLabel htmlFor="assignedAdjuster">Adjuster</FieldLabel>
                {isAdmin && adjusters.length > 0 ? (
                  <Controller
                    control={control}
                    name="assignedAdjuster"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={(val) => {
                          if (val) field.onChange(val);
                        }}
                      >
                        <SelectTrigger className="w-full">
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
                    )}
                  />
                ) : (
                  <Input
                    id="assignedAdjuster"
                    readOnly
                    className="bg-muted/50"
                    aria-invalid={!!errors.assignedAdjuster}
                    {...register('assignedAdjuster')}
                  />
                )}
                {errors.assignedAdjuster && (
                  <FieldError>{errors.assignedAdjuster.message}</FieldError>
                )}
              </Field>
            </div>

            <Field data-invalid={!!errors.incidentLocation}>
              <FieldLabel htmlFor="incidentLocation">Incident Location</FieldLabel>
              <Input
                id="incidentLocation"
                placeholder="e.g., M25 Junction 15, London"
                aria-invalid={!!errors.incidentLocation}
                {...register('incidentLocation')}
              />
              {errors.incidentLocation && (
                <FieldError>{errors.incidentLocation.message}</FieldError>
              )}
            </Field>

            <Field data-invalid={!!errors.incidentSummary}>
              <FieldLabel htmlFor="incidentSummary">Incident Summary</FieldLabel>
              <Textarea
                id="incidentSummary"
                rows={3}
                placeholder="Describe damage, third parties, and immediate needs..."
                aria-invalid={!!errors.incidentSummary}
                {...register('incidentSummary')}
              />
              {errors.incidentSummary && (
                <FieldError>{errors.incidentSummary.message}</FieldError>
              )}
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Spinner data-icon="inline-start" />}
              Create Claim
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
