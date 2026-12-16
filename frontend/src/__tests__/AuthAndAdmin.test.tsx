import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { AdminAdjustersPanel } from '@/components/admin/AdminAdjustersPanel';
import { BootstrapWelcomeScreen } from '@/components/auth/BootstrapWelcomeScreen';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { TopHeaderBar } from '@/components/layout/TopHeaderBar';
import { FilterBar } from '@/components/queue/FilterBar';
import { TooltipProvider } from '@/components/ui/tooltip';
import authReducer, {
  logout,
  returnToAdmin,
  setSession,
  startImpersonation,
} from '@/store/authSlice';
import { claimsApi } from '@/store/claimsApi';
import workbenchReducer, { setActiveAdjuster } from '@/store/workbenchSlice';

function createStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      workbench: workbenchReducer,
      [claimsApi.reducerPath]: claimsApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(claimsApi.middleware),
  });
}

describe('Auth, Bootstrap & Admin RBAC flows', () => {
  it('supports Admin impersonation and returning to Admin session in authSlice', () => {
    const store = createStore();
    store.dispatch(
      setSession({
        accessToken: 'admin-jwt',
        expiresInSeconds: 3600,
        user: {
          id: 1,
          username: 'admin',
          email: 'admin@protectyou.com',
          fullName: 'ProtectYou Claims Admin',
          role: 'ADMIN',
          assignedMarkets: ['UK', 'US'],
          impersonatedBy: null,
        },
      }),
    );

    store.dispatch(
      startImpersonation({
        accessToken: 'sarah-jwt',
        expiresInSeconds: 3600,
        user: {
          id: 2,
          username: 'sarah.chen',
          email: 'sarah.chen@protectyou.com',
          fullName: 'Sarah Chen',
          role: 'ADJUSTER',
          assignedMarkets: ['UK', 'US'],
          impersonatedBy: 'admin',
        },
      }),
    );

    expect(store.getState().auth.user?.role).toBe('ADJUSTER');
    expect(store.getState().auth.adminBackup?.user.username).toBe('admin');

    store.dispatch(returnToAdmin());
    expect(store.getState().auth.user?.role).toBe('ADMIN');
    expect(store.getState().auth.adminBackup).toBeNull();

    store.dispatch(logout());
    expect(store.getState().auth.accessToken).toBeNull();
  });

  it('loads initial demo data on empty landing and displays issued Admin credentials', async () => {
    const store = createStore();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          initialized: true,
          adjusterCount: 2,
          seededClaimCount: 14,
          adminCredentials: {
            userId: 1,
            username: 'admin',
            email: 'admin@protectyou.com',
            fullName: 'ProtectYou Claims Admin',
            role: 'ADMIN',
            temporaryPassword: 'Adm-TestPass1!',
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <Provider store={store}>
        <TooltipProvider>
          <BootstrapWelcomeScreen onProceedToManualLogin={vi.fn()} />
        </TooltipProvider>
      </Provider>,
    );

    expect(screen.getByText('Welcome to the ProtectYou Claims Workbench')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /load initial demo data/i }));

    await waitFor(() => {
      expect(screen.getByText('Admin Credentials Issued')).toBeInTheDocument();
    });

    expect(screen.getByText('Adm-TestPass1!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in as admin/i })).toBeInTheDocument();
    fetchSpy.mockRestore();
  });

  it('validates LoginScreen inputs with Zod before submitting', async () => {
    const store = createStore();

    render(
      <Provider store={store}>
        <TooltipProvider>
          <LoginScreen />
        </TooltipProvider>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Username or email is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  it('renders AdminAdjustersPanel with both adjusters and issues shareable credentials', async () => {
    const store = createStore();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 2,
              username: 'sarah.chen',
              email: 'sarah.chen@protectyou.com',
              fullName: 'Sarah Chen',
              assignedMarkets: ['UK', 'US'],
              active: true,
              createdAt: '2026-12-16T10:00:00Z',
              openClaimsCount: 7,
              slaBreachedCount: 2,
              totalNetExposureUsd: 142000,
            },
            {
              id: 3,
              username: 'marcus.vance',
              email: 'marcus.vance@protectyou.com',
              fullName: 'Marcus Vance',
              assignedMarkets: ['US', 'DE'],
              active: true,
              createdAt: '2026-12-16T10:00:00Z',
              openClaimsCount: 4,
              slaBreachedCount: 1,
              totalNetExposureUsd: 172252,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            userId: 2,
            username: 'sarah.chen',
            email: 'sarah.chen@protectyou.com',
            fullName: 'Sarah Chen',
            role: 'ADJUSTER',
            temporaryPassword: 'Adj-SharePass9!',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(
      <Provider store={store}>
        <TooltipProvider>
          <AdminAdjustersPanel onSwitchedToAdjuster={vi.fn()} />
        </TooltipProvider>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Sarah Chen')).toBeInTheDocument();
      expect(screen.getByText('Marcus Vance')).toBeInTheDocument();
    });

    const shareButtons = screen.getAllByRole('button', { name: /issue \/ share credentials/i });
    fireEvent.click(shareButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Shareable Adjuster Credentials')).toBeInTheDocument();
      expect(screen.getByText('Adj-SharePass9!')).toBeInTheDocument();
    });

    fetchSpy.mockRestore();
  });

  it('places adjuster filter inside FilterBar for ADMIN and omits adjuster switcher from TopHeaderBar', () => {
    const store = createStore();
    const adminUser = {
      id: 1,
      username: 'admin',
      email: 'admin@protectyou.com',
      fullName: 'ProtectYou Claims Admin',
      role: 'ADMIN' as const,
      assignedMarkets: ['UK', 'US'] as ('UK' | 'US')[],
      impersonatedBy: null,
    };

    const { rerender } = render(
      <Provider store={store}>
        <TooltipProvider>
          <TopHeaderBar
            user={adminUser}
            marketsCount={6}
            isConnected
            adminView="claims"
            onAdminViewChange={vi.fn()}
            onNewClaimClick={vi.fn()}
            onOpenProfile={vi.fn()}
            onLogout={vi.fn()}
          />
          <FilterBar markets={[]} adjusters={['Sarah Chen', 'Marcus Vance']} isAdmin />
        </TooltipProvider>
      </Provider>,
    );

    expect(screen.queryByLabelText('Active adjuster')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Filter by adjuster')).toBeInTheDocument();

    rerender(
      <Provider store={store}>
        <TooltipProvider>
          <FilterBar markets={[]} adjusters={['Sarah Chen', 'Marcus Vance']} isAdmin={false} />
        </TooltipProvider>
      </Provider>,
    );

    expect(screen.queryByLabelText('Filter by adjuster')).not.toBeInTheDocument();
  });

  it('keeps Admin ProfileDialog showing global summary and updates ClaimDetailPane when adjuster filter changes', async () => {
    const store = createStore();
    store.dispatch(
      setSession({
        accessToken: 'admin-jwt',
        expiresInSeconds: 3600,
        user: {
          id: 1,
          username: 'admin',
          email: 'admin@protectyou.com',
          fullName: 'ProtectYou Claims Admin',
          role: 'ADMIN',
          assignedMarkets: ['UK', 'US'],
          impersonatedBy: null,
        },
      }),
    );
    store.dispatch(setActiveAdjuster('Marcus Vance'));

    const sarahClaim = {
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
    };
    const marcusClaim = {
      ...sarahClaim,
      id: 4,
      claimNumber: 'CLM-US-2026-0404',
      marketCode: 'US',
      claimantName: 'Mia Morales',
      assignedAdjuster: 'Marcus Vance',
      currency: 'USD',
      netOutstandingExposure: 18500,
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
      const parsed = new URL(url, 'http://localhost:5173');
      const jsonResponse = (body: unknown) =>
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });

      if (parsed.pathname === '/api/v1/bootstrap/status') {
        return jsonResponse({ initialized: true, adjusterCount: 2, seededClaimCount: 14 });
      }
      if (parsed.pathname === '/api/v1/reference-data') {
        return jsonResponse({
          markets: [{ code: 'UK', name: 'United Kingdom', currency: 'GBP', fxRateToUsd: 1.27, defaultSlaHours: 48 }],
          policies: [],
          repairers: [],
          adjusters: ['Sarah Chen', 'Marcus Vance'],
        });
      }
      if (parsed.pathname === '/api/v1/workbench/summary') {
        const adj = parsed.searchParams.get('adjuster');
        if (adj === 'Marcus Vance') {
          return jsonResponse({
            openClaimsCount: 4,
            slaAtRiskCount: 1,
            slaBreachedCount: 1,
            totalNetExposureUsd: 55000,
            pendingRepairerCount: 1,
          });
        }
        return jsonResponse({
          openClaimsCount: 11,
          slaAtRiskCount: 2,
          slaBreachedCount: 3,
          totalNetExposureUsd: 314252,
          pendingRepairerCount: 2,
        });
      }
      if (parsed.pathname === '/api/v1/claims') {
        return jsonResponse({
          items: [marcusClaim],
          totalItems: 1,
          page: 0,
          size: 50,
          totalPages: 1,
        });
      }
      if (parsed.pathname === '/api/v1/claims/4') {
        return jsonResponse({
          ...marcusClaim,
          lineOfBusiness: 'MOTOR',
          incidentDate: '2026-12-12',
          reportedAt: '2026-12-12T10:00:00Z',
          incidentLocation: 'Austin, TX',
          incidentSummary: 'Fender collision.',
          grossReserve: 19000,
          paidToDate: 0,
          deductibleApplied: 500,
          netOutstandingExposure: 18500,
          coverageRemaining: 81500,
          overLimitWarning: false,
          netExposureUsd: 18500,
          claimant: {
            id: 4,
            fullName: 'Mia Morales',
            email: 'mia@example.com',
            phone: null,
            preferredContact: 'EMAIL',
          },
          policy: {
            id: 2,
            policyNumber: 'PY-US-MTR-10001',
            marketCode: 'US',
            lineOfBusiness: 'MOTOR',
            coverageLimit: 100000,
            deductible: 500,
            status: 'ACTIVE',
            holderName: 'Mia Morales',
          },
          allowedNextStatuses: ['SETTLEMENT_PENDING'],
          assignedRepairer: null,
          documents: [],
          events: [],
          messages: [],
        });
      }
      return jsonResponse({});
    });

    render(
      <Provider store={store}>
        <TooltipProvider>
          <App />
        </TooltipProvider>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('CLM-US-2026-0404').length).toBeGreaterThanOrEqual(2);
    });

    // Open Admin's profile popup while Marcus Vance filter is active
    fireEvent.click(screen.getByRole('button', { name: /protectyou claims admin/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Platform-Wide Caseload Overview (All Adjusters & Markets)'),
      ).toBeInTheDocument();
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('11');
    expect(dialog).toHaveTextContent('3');
    expect(dialog).not.toHaveTextContent('Open Claims4');

    fetchSpy.mockRestore();
  });
});
