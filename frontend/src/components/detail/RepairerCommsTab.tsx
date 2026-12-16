import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircleIcon,
  MailIcon,
  RefreshCwIcon,
  ReplyIcon,
  SendIcon,
  WrenchIcon,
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
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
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
import { cn } from '@/lib/utils';
import {
  repairerMessageSchema,
  simulateInboundSchema,
  type RepairerMessageFormValues,
  type SimulateInboundFormValues,
} from '@/schemas/claimSchemas';
import {
  extractProblemDetail,
  useAssignRepairerMutation,
  useRetryRepairerMessageMutation,
  useSendRepairerMessageMutation,
  useSimulateInboundReplyMutation,
} from '@/store/claimsApi';
import type { ClaimDetailDto, ProblemDetail, RepairerDto } from '@/types/claims';
import { formatDateTime } from '@/utils/formatters';

interface RepairerCommsTabProps {
  claim: ClaimDetailDto;
  repairers: RepairerDto[];
  actorName: string;
  onConflict: (problem: ProblemDetail) => void;
}

export function RepairerCommsTab({
  claim,
  repairers,
  actorName,
  onConflict,
}: RepairerCommsTabProps) {
  const [inboundOpen, setInboundOpen] = useState(false);

  const [assignRepairer, { isLoading: isAssigning }] = useAssignRepairerMutation();
  const [sendMessage, { isLoading: isSending }] = useSendRepairerMessageMutation();
  const [retryMessage, { isLoading: isRetrying }] = useRetryRepairerMessageMutation();
  const [simulateInbound, { isLoading: isSimulating }] = useSimulateInboundReplyMutation();

  const marketRepairers = repairers.filter((r) => r.marketCode === claim.marketCode);

  const outboundForm = useForm<RepairerMessageFormValues>({
    resolver: zodResolver(repairerMessageSchema),
    defaultValues: {
      subject: '',
      body: '',
      simulateFailure: false,
    },
  });

  const inboundForm = useForm<SimulateInboundFormValues>({
    resolver: zodResolver(simulateInboundSchema),
    defaultValues: {
      subject: `Re: ${claim.claimNumber} Repair Update`,
      body: 'Inspection completed. Parts ordered and repair bay scheduled for tomorrow morning.',
    },
  });

  const handleAssignRepairer = async (repairerIdStr: string | null) => {
    if (!repairerIdStr) return;
    try {
      await assignRepairer({
        claimId: claim.id,
        repairerId: Number(repairerIdStr),
        actor: actorName,
        version: claim.version,
      }).unwrap();
      toast.success('Partner repairer updated');
    } catch (err) {
      const problem = extractProblemDetail(err);
      if (problem?.status === 409) {
        onConflict(problem);
        return;
      }
      toast.error(problem?.detail ?? 'Failed to assign partner repairer');
    }
  };

  const onSendOutbound = async (values: RepairerMessageFormValues) => {
    const finalSubject =
      values.simulateFailure && !values.subject.includes('[SIMULATE_FAIL]')
        ? `[SIMULATE_FAIL] ${values.subject}`
        : values.subject;

    try {
      await sendMessage({
        claimId: claim.id,
        senderName: actorName,
        subject: finalSubject,
        body: values.body,
      }).unwrap();
      toast.success('Message queued in partner outbox');
      outboundForm.reset({ subject: '', body: '', simulateFailure: false });
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to queue repairer message');
    }
  };

  const handleRetry = async (messageId: number) => {
    try {
      await retryMessage({ claimId: claim.id, messageId }).unwrap();
      toast.success('Message re-queued for async dispatch');
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Retry failed');
    }
  };

  const onSimulateInbound = async (values: SimulateInboundFormValues) => {
    try {
      await simulateInbound({
        claimId: claim.id,
        subject: values.subject,
        body: values.body,
      }).unwrap();
      toast.success('Simulated inbound repairer reply');
      setInboundOpen(false);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to simulate inbound reply');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <WrenchIcon className="size-4 text-primary" />
              Partner Repairer Assignment ({claim.marketCode})
            </CardTitle>
            <CardDescription>
              {claim.assignedRepairer
                ? `${claim.assignedRepairer.name} · ${claim.assignedRepairer.email} · ${claim.assignedRepairer.phone} · SLA ${claim.assignedRepairer.slaResponseHours}h`
                : 'Select a market-matched partner repairer to enable outbound messaging.'}
            </CardDescription>
          </div>

          <Select
            value={claim.assignedRepairer ? String(claim.assignedRepairer.id) : ''}
            onValueChange={(val) => void handleAssignRepairer(val)}
            disabled={isAssigning}
          >
            <SelectTrigger aria-label="Assign partner repairer" className="w-[260px]">
              <SelectValue>
                {(val: string) => {
                  const match = marketRepairers.find((r) => String(r.id) === val);
                  return match ? `${match.name} (${match.specialty})` : 'Assign partner repairer...';
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {marketRepairers.map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.name} ({r.specialty})
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Partner Communication Thread</CardTitle>
            <CardDescription>
              Transactional outbox dispatch (`QUEUED` &rarr; `DISPATCHED` &rarr; `DELIVERED` / `FAILED`)
            </CardDescription>
          </div>

          {claim.assignedRepairer && (
            <Dialog open={inboundOpen} onOpenChange={setInboundOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                <ReplyIcon data-icon="inline-start" />
                Simulate Repairer Reply
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Simulate Partner Repairer Reply</DialogTitle>
                  <DialogDescription>
                    Simulates an inbound webhook response from {claim.assignedRepairer.name}.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={inboundForm.handleSubmit(onSimulateInbound)}
                  className="flex flex-col gap-3"
                >
                  <FieldGroup>
                    <Field data-invalid={!!inboundForm.formState.errors.subject}>
                      <FieldLabel htmlFor="inboundSubject">Subject</FieldLabel>
                      <Input
                        id="inboundSubject"
                        aria-invalid={!!inboundForm.formState.errors.subject}
                        {...inboundForm.register('subject')}
                      />
                      {inboundForm.formState.errors.subject && (
                        <FieldError>{inboundForm.formState.errors.subject.message}</FieldError>
                      )}
                    </Field>
                    <Field data-invalid={!!inboundForm.formState.errors.body}>
                      <FieldLabel htmlFor="inboundBody">Message</FieldLabel>
                      <Textarea
                        id="inboundBody"
                        rows={3}
                        aria-invalid={!!inboundForm.formState.errors.body}
                        {...inboundForm.register('body')}
                      />
                      {inboundForm.formState.errors.body && (
                        <FieldError>{inboundForm.formState.errors.body.message}</FieldError>
                      )}
                    </Field>
                  </FieldGroup>
                  <DialogFooter>
                    <Button type="submit" disabled={isSimulating}>
                      {isSimulating && <Spinner data-icon="inline-start" />}
                      Record Inbound Reply
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {claim.messages.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MailIcon />
                </EmptyMedia>
                <EmptyTitle>No repairer messages yet</EmptyTitle>
                <EmptyDescription>
                  Queue a message below once a partner repairer is assigned.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col gap-3">
              {claim.messages.map((msg) => {
                const isOutbound = msg.direction === 'OUTBOUND';
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col gap-2 rounded-lg border p-3',
                      isOutbound ? 'bg-card' : 'bg-accent/40 border-primary/20',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={isOutbound ? 'secondary' : 'default'}>
                          {msg.direction}
                        </Badge>
                        <span className="text-xs font-semibold">{msg.senderName}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {formatDateTime(msg.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {(msg.dispatchStatus === 'QUEUED' || msg.dispatchStatus === 'DISPATCHED') && (
                          <Badge variant="secondary" className="gap-1">
                            <Spinner />
                            {msg.dispatchStatus}
                          </Badge>
                        )}
                        {msg.dispatchStatus === 'DELIVERED' && (
                          <Badge
                            variant="outline"
                            className="border-emerald-200 bg-emerald-50 text-emerald-800"
                          >
                            DELIVERED
                          </Badge>
                        )}
                        {msg.dispatchStatus === 'FAILED' && (
                          <>
                            <Badge variant="destructive">
                              FAILED (attempts: {msg.attemptCount})
                            </Badge>
                            <Button
                              variant="outline"
                              size="xs"
                              disabled={isRetrying}
                              onClick={() => void handleRetry(msg.id)}
                            >
                              <RefreshCwIcon data-icon="inline-start" />
                              Retry
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-sm font-medium">{msg.subject}</div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{msg.body}</p>

                    {msg.lastError && (
                      <Alert variant="destructive">
                        <AlertCircleIcon />
                        <AlertTitle>Outbox Delivery Error</AlertTitle>
                        <AlertDescription>{msg.lastError}</AlertDescription>
                      </Alert>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {claim.assignedRepairer && (
            <form
              onSubmit={outboundForm.handleSubmit(onSendOutbound)}
              className="rounded-lg border bg-muted/20 p-3.5"
            >
              <FieldGroup>
                <Field data-invalid={!!outboundForm.formState.errors.subject}>
                  <FieldLabel htmlFor="msgSubject">
                    New Message to {claim.assignedRepairer.name}
                  </FieldLabel>
                  <Input
                    id="msgSubject"
                    placeholder="Subject (e.g., Supplement approval & calibration ETA)"
                    aria-invalid={!!outboundForm.formState.errors.subject}
                    {...outboundForm.register('subject')}
                  />
                  {outboundForm.formState.errors.subject && (
                    <FieldError>{outboundForm.formState.errors.subject.message}</FieldError>
                  )}
                </Field>

                <Field data-invalid={!!outboundForm.formState.errors.body}>
                  <FieldLabel htmlFor="msgBody">Message Body</FieldLabel>
                  <Textarea
                    id="msgBody"
                    rows={3}
                    placeholder="Write instructions or questions for the repairer..."
                    aria-invalid={!!outboundForm.formState.errors.body}
                    {...outboundForm.register('body')}
                  />
                  {outboundForm.formState.errors.body && (
                    <FieldError>{outboundForm.formState.errors.body.message}</FieldError>
                  )}
                </Field>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="rounded border-input"
                      {...outboundForm.register('simulateFailure')}
                    />
                    Simulate gateway timeout (`[SIMULATE_FAIL]`) to test retry
                  </label>

                  <Button type="submit" size="sm" disabled={isSending}>
                    {isSending ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
                    Queue Outbound Message
                  </Button>
                </div>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
