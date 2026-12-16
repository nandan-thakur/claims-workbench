import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { ClaimDetailPane } from '@/components/detail/ClaimDetailPane';
import { TooltipProvider } from '@/components/ui/tooltip';
import authReducer from '@/store/authSlice';
import { claimsApi } from '@/store/claimsApi';
import workbenchReducer from '@/store/workbenchSlice';
import type { ClaimDetailDto } from '@/types/claims';

function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      workbench: workbenchReducer,
      [claimsApi.reducerPath]: claimsApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(claimsApi.middleware),
  });
}

const SAMPLE_DETAIL: ClaimDetailDto = {
  id: 1,
  claimNumber: 'CLM-UK-2026-0101',
  marketCode: 'UK',
  lineOfBusiness: 'MOTOR',
  status: 'UNDER_REVIEW',
  allowedNextStatuses: ['AWAITING_DOCUMENTS', 'REPAIR_AUTHORIZED', 'REJECTED'],
  priority: 'CRITICAL',
  assignedAdjuster: 'Sarah Chen',
  incidentDate: '2026-12-12',
  reportedAt: '2026-12-12T09:30:00Z',
  slaDueAt: '2026-12-14T09:30:00Z',
  slaBreached: true,
  incidentLocation: 'M25 Junction 15, London',
  incidentSummary: 'Multi-vehicle EV collision requiring battery tray inspection.',
  currency: 'GBP',
  grossReserve: 48500,
  paidToDate: 4200,
  deductibleApplied: 500,
  netOutstandingExposure: 43800,
  coverageRemaining: -3500,
  overLimitWarning: true,
  netExposureUsd: 55626,
  version: 2,
  policy: {
    id: 1,
    policyNumber: 'PY-UK-MTR-88412',
    marketCode: 'UK',
    lineOfBusiness: 'MOTOR',
    holderName: 'Oliver Bennett',
    coverageLimit: 45000,
    deductible: 500,
    status: 'ACTIVE',
  },
  claimant: {
    id: 1,
    fullName: 'Oliver Bennett',
    email: 'oliver.bennett@example.co.uk',
    phone: '+44 20 7946 0921',
    preferredContact: 'EMAIL',
  },
  assignedRepairer: {
    id: 1,
    name: 'Thames Prestige Motorworks',
    marketCode: 'UK',
    specialty: 'MOTOR',
    email: 'dispatch@thamesmotorworks.co.uk',
    phone: '+44 20 7946 0800',
    slaResponseHours: 8,
  },
  events: [
    {
      id: 1,
      eventType: 'RESERVE_UPDATED',
      actor: 'Sarah Chen',
      summary: 'Updated gross reserve to GBP 48,500.00.',
      createdAt: '2026-12-15T16:45:00Z',
    },
  ],
  documents: [],
  messages: [],
};

describe('ClaimDetailPane', () => {
  it('displays over-limit warning alert and dynamic allowed transition buttons', () => {
    const store = createTestStore();

    render(
      <Provider store={store}>
        <TooltipProvider>
          <ClaimDetailPane
            claim={SAMPLE_DETAIL}
            repairers={[]}
            actorName="Sarah Chen"
            isLoading={false}
            onRefresh={vi.fn()}
          />
        </TooltipProvider>
      </Provider>,
    );

    expect(screen.getByText('Reserve Exceeds Policy Coverage Limit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /repair authorized/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /awaiting docs/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /rejected/i })).toBeInTheDocument();
  });

  it('shows 409 conflict alert and triggers refresh when stale version occurs', async () => {
    const store = createTestStore();
    const onRefresh = vi.fn();

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          title: 'Stale Claim Version Conflict',
          status: 409,
          detail: 'Claim was updated by another session (server version 3, your version 2).',
          currentVersion: 3,
        }),
        { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );

    render(
      <Provider store={store}>
        <TooltipProvider>
          <ClaimDetailPane
            claim={SAMPLE_DETAIL}
            repairers={[]}
            actorName="Sarah Chen"
            isLoading={false}
            onRefresh={onRefresh}
          />
        </TooltipProvider>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /repair authorized/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm transition/i }));

    await waitFor(() => {
      expect(screen.getByText('Stale Claim Version Conflict (HTTP 409)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /refresh latest claim/i }));
    expect(onRefresh).toHaveBeenCalledOnce();
    fetchSpy.mockRestore();
  });
});
