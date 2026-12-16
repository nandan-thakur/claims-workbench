import { z } from 'zod';

export const createClaimSchema = z.object({
  policyId: z.number({ error: 'Select a policy' }).int().positive('Select a policy'),
  claimantName: z.string().trim().min(2, 'Claimant name is required'),
  claimantEmail: z.string().trim().email('Valid email address required'),
  claimantPhone: z.string().trim().optional(),
  incidentDate: z.string().min(1, 'Incident date is required'),
  incidentLocation: z.string().trim().min(3, 'Incident location is required'),
  incidentSummary: z.string().trim().min(10, 'Provide at least 10 characters of incident summary'),
  priority: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  initialReserve: z.number({ error: 'Enter a valid reserve' }).min(0, 'Initial reserve cannot be negative'),
  assignedAdjuster: z.string().trim().min(2, 'Assigned adjuster is required'),
});

export type CreateClaimFormValues = z.infer<typeof createClaimSchema>;

export const updateExposureSchema = z
  .object({
    grossReserve: z.number({ error: 'Enter a valid amount' }).min(0, 'Gross reserve cannot be negative'),
    paidToDate: z.number({ error: 'Enter a valid amount' }).min(0, 'Paid to date cannot be negative'),
    deductibleApplied: z.number({ error: 'Enter a valid amount' }).min(0, 'Deductible cannot be negative'),
    reason: z.string().trim().optional(),
  })
  .refine((data) => data.paidToDate <= data.grossReserve, {
    message: 'Paid to date cannot exceed gross reserve',
    path: ['paidToDate'],
  });

export type UpdateExposureFormValues = z.infer<typeof updateExposureSchema>;

export const statusTransitionSchema = z.object({
  reason: z.string().trim().optional(),
});

export type StatusTransitionFormValues = z.infer<typeof statusTransitionSchema>;

export const repairerMessageSchema = z.object({
  subject: z.string().trim().min(3, 'Subject is required').max(200),
  body: z.string().trim().min(5, 'Message body is required'),
  simulateFailure: z.boolean().optional(),
});

export type RepairerMessageFormValues = z.infer<typeof repairerMessageSchema>;

export const simulateInboundSchema = z.object({
  subject: z.string().trim().min(3, 'Subject is required').max(200),
  body: z.string().trim().min(3, 'Reply body is required'),
});

export type SimulateInboundFormValues = z.infer<typeof simulateInboundSchema>;
