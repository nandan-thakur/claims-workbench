import { describe, expect, it } from 'vitest';
import { createClaimSchema, updateExposureSchema } from '@/schemas/claimSchemas';
import workbenchReducer, {
  resetFilters,
  setActiveAdjuster,
  setMarketFilter,
} from '@/store/workbenchSlice';

describe('Workbench store and Zod validation schemas', () => {
  it('updates and resets market and adjuster filters in workbenchSlice', () => {
    const withMarket = workbenchReducer(undefined, setMarketFilter('UK'));
    const updated = workbenchReducer(withMarket, setActiveAdjuster('Sarah Chen'));
    expect(updated.marketFilter).toBe('UK');
    expect(updated.activeAdjuster).toBe('Sarah Chen');

    const reset = workbenchReducer(updated, resetFilters());
    expect(reset.marketFilter).toBe('ALL');
    expect(reset.activeAdjuster).toBe('ALL');
  });

  it('rejects exposure update when paidToDate exceeds grossReserve', () => {
    const parsed = updateExposureSchema.safeParse({
      grossReserve: 5000,
      paidToDate: 6000,
      deductibleApplied: 500,
    });
    expect(parsed.success).toBe(false);
  });

  it('validates FNOL createClaimSchema inputs cleanly', () => {
    const valid = createClaimSchema.safeParse({
      policyId: 1,
      claimantName: 'Oliver Bennett',
      claimantEmail: 'oliver@example.co.uk',
      incidentDate: '2026-12-15',
      incidentLocation: 'M25 Junction 15',
      incidentSummary: 'Rear bumper and sensor impact in traffic.',
      priority: 'HIGH',
      initialReserve: 4500,
      assignedAdjuster: 'Sarah Chen',
    });
    expect(valid.success).toBe(true);
  });
});
