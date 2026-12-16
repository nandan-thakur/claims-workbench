import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CaseloadQueue } from '@/components/queue/CaseloadQueue';
import type { ClaimQueueItemDto } from '@/types/claims';

const SAMPLE_ITEMS: ClaimQueueItemDto[] = [
  {
    id: 1,
    claimNumber: 'CLM-UK-2026-0101',
    marketCode: 'UK',
    lineOfBusiness: 'MOTOR',
    status: 'UNDER_REVIEW',
    priority: 'CRITICAL',
    claimantName: 'Oliver Bennett',
    policyNumber: 'PY-UK-MTR-88412',
    assignedAdjuster: 'Sarah Chen',
    currency: 'GBP',
    netOutstandingExposure: 43800,
    overLimitWarning: true,
    slaDueAt: '2026-12-14T09:30:00Z',
    slaBreached: true,
    updatedAt: '2026-12-15T16:45:00Z',
    version: 2,
  },
  {
    id: 2,
    claimNumber: 'CLM-US-2026-0201',
    marketCode: 'US',
    lineOfBusiness: 'MOTOR',
    status: 'REPAIR_AUTHORIZED',
    priority: 'HIGH',
    claimantName: 'Elena Rostova',
    policyNumber: 'PY-US-MTR-55102',
    assignedAdjuster: 'Sarah Chen',
    currency: 'USD',
    netOutstandingExposure: 25800,
    overLimitWarning: false,
    slaDueAt: '2026-12-18T14:00:00Z',
    slaBreached: false,
    updatedAt: '2026-12-15T18:10:00Z',
    version: 1,
  },
];

describe('CaseloadQueue', () => {
  it('renders claims, SLA breach indicators, and handles selection & keyboard navigation', () => {
    const onSelectClaim = vi.fn();

    render(
      <CaseloadQueue
        items={SAMPLE_ITEMS}
        totalItems={2}
        selectedClaimId={1}
        isLoading={false}
        onSelectClaim={onSelectClaim}
      />,
    );

    expect(screen.getByText('CLM-UK-2026-0101')).toBeInTheDocument();
    expect(screen.getByText('Oliver Bennett')).toBeInTheDocument();
    expect(screen.getByLabelText('Over policy limit')).toBeInTheDocument();

    fireEvent.click(screen.getByText('CLM-US-2026-0201'));
    expect(onSelectClaim).toHaveBeenCalledWith(2);

    fireEvent.keyDown(window, { key: 'j' });
    expect(onSelectClaim).toHaveBeenCalledWith(2);
  });

  it('renders empty state and reset button when no items match', () => {
    const onResetFilters = vi.fn();

    render(
      <CaseloadQueue
        items={[]}
        totalItems={0}
        selectedClaimId={null}
        isLoading={false}
        onSelectClaim={vi.fn()}
        onResetFilters={onResetFilters}
      />,
    );

    expect(screen.getByText('No matching claims')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /clear all filters/i }));
    expect(onResetFilters).toHaveBeenCalledOnce();
  });
});
