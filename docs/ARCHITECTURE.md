# Architecture — ProtectYou Insurance Claims Workbench

## 1. Problem Decomposition & Adjuster Workflow

Claims adjusters at ProtectYou Insurance currently switch across legacy policy systems, spreadsheets, and email clients to manage motor and property claims across six markets. This workbench unifies the adjuster's core daily loop:

1. **Triage & Prioritize Caseload**: Filter by market (`UK`, `US`, `DE`, `SG`, `AU`, `JP`), line of business (`MOTOR`, `PROPERTY`), claim status, and SLA breach risk; scan total outstanding liability exposure normalized to USD alongside local currency amounts.
2. **Review Claim & Policy Context**: Inspect claimant details, policy coverage limits, deductibles, and incident notes in a single master-detail split pane without losing queue context.
3. **Govern Lifecycle Transitions**: Advance claims through a validated state machine (`FNOL_RECEIVED` → `UNDER_REVIEW` → `AWAITING_DOCUMENTS` / `REPAIR_AUTHORIZED` → `IN_REPAIR` → `SETTLEMENT_PENDING` → `SETTLED` → `CLOSED`), recording an immutable `ClaimEvent` audit log on every change.
4. **Manage Liability Exposure**: Update `grossReserve`, `paidToDate`, and `deductibleApplied` with automated calculation of `netOutstandingExposure` and `coverageRemaining`, surfacing immediate guardrails when reserves approach or exceed `coverageLimit`.
5. **Attach & Verify Evidence**: Upload claim documents (estimates, photos, police reports) with async virus/metadata scanning status (`SCANNING` → `VERIFIED` / `QUARANTINED`).
6. **Coordinate Partner Repairers**: Assign a market-matched repairer and exchange messages through a transactional outbox with visible delivery state (`QUEUED` → `DISPATCHED` → `DELIVERED` / `FAILED`) and one-click retry.

---

## 2. Domain Entity Model

```mermaid
erDiagram
    MARKET ||--o{ POLICY : governs
    MARKET ||--o{ CLAIM : categorizes
    MARKET ||--o{ REPAIRER : operates_in
    POLICY ||--o{ CLAIM : covers
    CLAIMANT ||--o{ CLAIM : files
    REPAIRER ||--o{ CLAIM : assigned_to
    CLAIM ||--o{ CLAIM_EVENT : logs
    CLAIM ||--o{ CLAIM_DOCUMENT : attaches
    CLAIM ||--o{ REPAIRER_MESSAGE : exchanges
    REPAIRER ||--o{ REPAIRER_MESSAGE : participates
```

### Core Liability Exposure Formula
All financial fields are persisted as fixed-precision `NUMERIC(14,2)` in the claim's market currency:
- `netOutstandingExposure = max(0, grossReserve - paidToDate - deductibleApplied)`
- `coverageRemaining = policy.coverageLimit - grossReserve`
- `overLimitWarning = grossReserve > policy.coverageLimit`
- `netExposureUsd = netOutstandingExposure * market.fxRateToUsd` (used for cross-market adjuster workload rollups)

---

## 3. Claim Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> FNOL_RECEIVED
    FNOL_RECEIVED --> UNDER_REVIEW: Start Review
    UNDER_REVIEW --> AWAITING_DOCUMENTS: Request Docs
    UNDER_REVIEW --> REPAIR_AUTHORIZED: Authorize Repair
    UNDER_REVIEW --> REJECTED: Reject Claim
    AWAITING_DOCUMENTS --> UNDER_REVIEW: Resume Review
    AWAITING_DOCUMENTS --> REJECTED: Reject Claim
    REPAIR_AUTHORIZED --> IN_REPAIR: Vehicle/Property In Repair
    IN_REPAIR --> SETTLEMENT_PENDING: Repair Complete
    SETTLEMENT_PENDING --> SETTLED: Approve Settlement
    SETTLED --> CLOSED: Close Claim
    CLOSED --> UNDER_REVIEW: Reopen (reason required)
```

Terminal / guarded rules:
- Invalid transitions return HTTP `422 Unprocessable Content` (`HttpStatus.UNPROCESSABLE_CONTENT` in Spring Framework 7) via RFC 7807 `ProblemDetail`.
- Reopening from `CLOSED` or rejecting a claim requires a non-blank `reason`.

---

## 4. Synchronous vs. Asynchronous Boundaries

| Capability | Pattern | Why |
| :--- | :--- | :--- |
| Queue search & KPI summary (`GET`) | **Synchronous** | Adjusters need immediate, consistent queue state when triaging |
| Claim status / reserve / repairer mutations (`PATCH`) | **Synchronous + `@Version`** | Prevents concurrent adjusters from overwriting each other's financial or lifecycle edits |
| Document upload (`POST` → `202`) | **Sync ingest + Async scan** | Persisting bytes + DB metadata is fast and atomic; AV scanning/indexing runs asynchronously without blocking the UI thread |
| Partner repairer message (`POST` → `202`) | **Transactional Outbox + Async dispatch** | External repairer email/webhook latency or outages must never fail or roll back the adjuster's local claim record |

---

## 5. Failure Modes & Resilience

- **Stale Data / Concurrent Edits**: Every mutable claim update requires the client's `version`. On mismatch, explicit version checks + JPA `@Version` trigger an HTTP `409 Conflict` `ProblemDetail` payload containing `currentVersion` and `currentStatus` so the UI prompts the adjuster to refresh rather than silently clobbering changes.
- **Partial Writes**: Status changes, reserve updates, document metadata creation, and repairer outbox inserts all execute inside `@Transactional` boundaries paired with immutable `ClaimEvent` inserts. `@Async` workers (`DocumentScanWorker`, `RepairerDispatchWorker`) live in separate Spring beans triggered via `TransactionSynchronizationManager.afterCommit()` so background threads never read uncommitted data. On document upload, if disk persistence fails, the transaction rolls back; if DB commit fails, orphan file cleanup executes.
- **Slow or Failing Downstream Partners**: Partner repairer dispatch runs asynchronously (`@Async` with `claimsAsyncExecutor`). Failures transition the message to `FAILED` with `lastError` and `attemptCount` recorded, surfacing a `Retry` action in the workbench UI.

---

## 6. Frontend Application Architecture (`frontend/`)

- **UI System**: `shadcn/ui` (`base-nova` / Base UI primitives) styled with Tailwind CSS v4 semantic tokens in `src/index.css`.
- **Server Cache, Auth & UI State**: Unified Redux Toolkit store (`src/store/store.ts`) combining **RTK Query** (`claimsApi.ts` with Bearer JWT header injection, auto-logout on `401`, and tag invalidation), `authSlice.ts` (`sessionStorage` session + `adminBackup` impersonation state), and `workbenchSlice.ts`.
- **Role-Aware Views**:
  - Unseeded DB renders `BootstrapWelcomeScreen` (with **"Load Initial Demo Data"** and one-time Admin credentials display).
  - Unauthenticated seeded DB renders `LoginScreen`.
  - `ADMIN` accesses all claims, claim adjuster reassignment, and `AdminAdjustersPanel` (inspect adjusters, issue shareable reviewer credentials, or **Log In as Adjuster**).
  - `ADJUSTER` sees a dedicated scoped **Adjuster Panel** + `ProfileDialog` (with password rotation).
- **Validation**: Schema-first client validation via **React Hook Form + Zod** (`claimSchemas.ts`, `authSchemas.ts`).

---

## 7. Security, Empty-First Bootstrap & RBAC Architecture

- **Empty-First Startup**: Flyway creates tables (`V1__init_schema.sql`, `V2__security_users.sql`) with zero seed rows. `POST /api/v1/bootstrap/seed-demo` atomically runs `db/seed/demo_seed.sql` and creates 1 `ADMIN` + 2 `ADJUSTER` accounts (`Sarah Chen`, `Marcus Vance`), returning one-time Admin credentials (`409 Conflict` if invoked again).
- **Stateless JWT RBAC**: `POST /api/v1/auth/login` issues an HS256 JWT (`NimbusJwtEncoder`) with `role`, `fullName`, `assignedMarkets`, and optional `impersonatedBy`.
- **Row-Level Isolation**: `CurrentUserService.ensureClaimAccess(claim)` enforces that `ADJUSTER` users can only read/mutate claims assigned to them (`403 Forbidden` otherwise), while `ADMIN` users have full access, `/api/v1/admin/**` adjuster management, credential reset, impersonation, and claim reassignment (`PATCH /api/v1/claims/{claimId}/adjuster`).
