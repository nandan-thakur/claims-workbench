# AI Working Journal — ProtectYou Claims Workbench

> **Purpose**: Mandatory living record of how the developer directed, challenged, and overrode AI proposals throughout the architecture, implementation, and verification of the ProtectYou Insurance Claims Workbench.

---

## Entry 1 — Problem Decomposition, Monorepo Layout & Contract Boundaries

**Context**: Translating an intentionally underspecified brief (*"Claims Workbench for motor and property claims across six markets; backend built by a separate team"*) into an actionable repository and architecture.

- **What AI Proposed**:
  - Proposed splitting the backend into four separate microservices (Claims, Documents, Notifications, Policy) with an embedded H2 database and Lombok.
  - Initially placed `contracts/` at the repository root alongside `docs/` and proposed keeping `README` and technical docs split across root folders.
  - Proposed a broad single-pass scaffold filling `backend/` and `frontend/` immediately.

- **Developer Direction, Challenge & Override**:
  - **Overrode premature microservices**: Directed a **Modular Monolith** backed by an explicit **OpenAPI 3.0.3 contract** so separate frontend/backend teams can work against a shared contract without distributed-transaction overhead in a sprint timeframe.
  - **Overrode folder layout & workspace tooling**: Directed a clean `claims-workbench/` parent directory keeping `backend/` and `frontend/` empty initially, consolidated **all** documentation (`ARCHITECTURE.md`, `ROADMAP.md`, `AI_WORKING_JOURNAL.md`, `adr/*`, and `contracts/openapi.yaml`) inside `docs/`, added a root `package.json` npm workspace to orchestrate both backend and frontend from the root, and added `AGENTS.md`.
  - **Directed Git & execution discipline**: Required initializing `main` cleanly before phase work, then moving active development onto a `development` branch with phase-by-phase review gates.

- **Outcome**:
  - Clean contract-first repository structure on `main` (`c3cbbc9`) and `development`, with unified root npm scripts (`db:*`, `backend:*`, `frontend:*`), explicit `AGENTS.md` guardrails, and clear service/team boundaries documented in `ADR-001`.

---

## Entry 2 — Technology Stack Upgrades, Latest-Version Verification & Sync/Async Resilience

**Context**: Finalizing exact database, state management, form validation, UI component library, and operational failure-handling patterns before writing implementation code.

- **What AI Proposed**:
  - Proposed PostgreSQL 17 (after earlier suggesting H2), TanStack Query for server state, custom Tailwind component styling, and a synchronous `200 OK` endpoint for partner repairer messaging.

- **Developer Direction, Challenge & Override**:
  - **Overrode database version**: Directed upgrading from PostgreSQL 17 to **PostgreSQL 19** (`postgres:19-alpine`) via Docker Compose.
  - **Rejected TanStack Query → Mandated Redux Toolkit + RTK Query**: Challenged the extra wiring of separate server-cache and UI-state libraries; directed **Redux Toolkit + RTK Query** (`createApi` + tag invalidation) to unify API caching and workbench UI state with less boilerplate.
  - **Mandated React Hook Form + Zod + `shadcn/ui`**: Directed **React Hook Form + Zod** for declarative schema-validated forms and **`shadcn/ui`** for fast, consistent accessible components.
  - **Enforced online version verification**: Directed fetching and confirming latest stable software versions from the internet (`Spring Boot 4.2.0`, `springdoc 3.3.0`, `PostgreSQL 19`, `Vite 8.4.4`, `React 19.3.1`, `RTK 2.16.0`, `RHF 7.93.0`, `Zod 4.6.7`, `shadcn 4.24.1`) rather than relying on stale model defaults.
  - **Overrode sync repairer messaging**: Directed a **Transactional Outbox (`202 Accepted`)** with `@Async` dispatch, `[SIMULATE_FAIL]` fault injection, manual retry, and `@Version` optimistic locking (`409 Conflict` with `currentVersion` / `currentStatus`).

- **Outcome**:
  - Updated `docker-compose.yml`, `AGENTS.md`, `README.md`, `ADR-002`, `ADR-003`, and `docs/contracts/openapi.yaml` so backend and frontend contracts reflect production-realistic concurrency and failure resilience.

---

## Entry 3 — Phase 2: Spring Boot 4.2.0 (Java 25), PostgreSQL 19 & Flyway Migrations

**Context**: Bootstrapping the Java 25 + Spring Boot 4 backend and verifying Flyway migrations against live Dockerized PostgreSQL 19.

- **What AI Proposed**:
  - Generated `backend/` via `start.spring.io`, configured `pom.xml` with `4.2.0.RELEASE`, mounted PostgreSQL volume at `/var/lib/postgresql/data`, and wrote `V1__init_schema.sql` using PostgreSQL's `TIMESTAMPTZ` shorthand.

- **Developer Direction, Challenge & Override**:
  - **Rejected Lombok on Java 25**: Confirmed zero annotation-processor fragility by using native Java 25 `record` DTOs and explicit JPA entities.
  - **Caught & resolved Maven Central coordinate mismatch**: `./mvnw.cmd test` failed because `4.2.0.RELEASE` does not exist on Maven Central (`4.2.0` is published); corrected parent POM version.
  - **Caught & resolved PostgreSQL 19 Docker mount change**: `postgres:19-alpine` failed healthcheck on `/var/lib/postgresql/data`; inspected `docker logs`, identified Postgres 18+/19's `/var/lib/postgresql` mount requirement, and updated `docker-compose.yml`.
  - **Caught & resolved Flyway cross-engine SQL incompatibility**: `TIMESTAMPTZ` failed under H2 PostgreSQL-compatibility integration tests; replaced with SQL-standard `TIMESTAMP WITH TIME ZONE` so identical Flyway migrations run cleanly on both PostgreSQL 19 and H2.
  - **Resolved local `JAVA_HOME` mismatch**: Identified stale `JAVA_HOME` (`jdk-21`) on Windows and targeted installed OpenJDK `25.0.5.1`.

- **Outcome**:
  - `protectyou-claims-db` (`postgres:19-alpine`) running healthy; Spring Boot `4.2.0` applied Flyway `V1` and `V2` on live `PostgreSQL 19.0` and returned `{"status":"UP"}` from `/actuator/health` (`1290f44`).

---

## Entry 4 — Phase 3: Backend Domain, Async Workers, REST API & Integration Tests

**Context**: Implementing the OpenAPI 3.0.3 contract, state machine, liability exposure math, async document/repairer workers, and unit/integration tests.

- **What AI Proposed**:
  - Implemented the 6-module backend (`market`, `policy`, `claimant`, `claim`, `document`, `repairer`), RFC 7807 `GlobalExceptionHandler`, and 13 unit + `MockMvc` tests.
  - Initial `LocalFileStorageService` used `PathResource`, and initial `ClaimWorkbenchIntegrationTest` extracted created IDs via greedy regex `.*"id":(\d+).*`.

- **Developer Direction, Challenge & Override**:
  - **Enforced Spring AOP `@Async` + transaction-commit safety**: Separated `DocumentScanWorker` and `RepairerDispatchWorker` into dedicated beans triggered via `TransactionSynchronizationManager.afterCommit()` so async threads never bypass proxies or read uncommitted rows.
  - **Eliminated `open-in-view` N+1 / lazy-load risks**: Added `@EntityGraph` hydration on `ClaimRepository` queries.
  - **Fixed deprecation & test bug**: Replaced deprecated `PathResource` with `FileSystemResource` (zero Java 25 compiler warnings) and replaced greedy regex in `ClaimWorkbenchIntegrationTest` after it matched nested `policy.id` (`404` test failure caught on first run).

- **Outcome**:
  - All `13/13` unit and `MockMvc` integration tests passed with zero warnings; live probe against PostgreSQL 19 verified `/api/v1/workbench/summary`, `/api/v1/claims?marketCode=UK`, and `/v3/api-docs` (`200 OK`) (`66e7344`).

---

## Entry 5 — Phase 4: Frontend Scaffolding (`create-vite`, `shadcn/ui`, RTK Query, RHF + Zod)

**Context**: Setting up the Vite + React 19 + TypeScript + `shadcn/ui` frontend workspace and typed state/validation layer.

- **What AI Proposed**:
  - Initially wrote `frontend/package.json`, `tsconfig.json`, and `vite.config.ts` manually instead of invoking the official `create-vite` CLI.

- **Developer Direction, Challenge & Override**:
  - **Rejected manual starter creation (Developer Override)**: Developer explicitly interrupted and instructed AI to use the standard `create-vite` CLI workflow (`npx create-vite@latest frontend --template react-ts`), then add `shadcn/ui` cleanly via `npx shadcn@latest init` and `npx shadcn@latest add`.
  - **Caught TypeScript 7.0.2 & `shadcn` CLI compatibility issues**:
    - Removed `typescript-eslint` peer conflict by adopting `create-vite`'s native `oxlint` (`1.97.0`) alongside TypeScript `7.0.2`.
    - Removed deprecated `baseUrl` (`TS5102` in TypeScript 7.0) and switched `vite.config.ts` from `__dirname` to `import.meta.dirname`.
    - Fixed `shadcn@4.24.1`-generated `"cn"` imports across `src/components/ui/*.tsx`, removed Next.js `next-themes` from `sonner.tsx`, and removed unused `React` import in `scroll-area.tsx`.

- **Outcome**:
  - Official Vite `8.4.4` + React `19.3.1` + `shadcn/ui` (`base-nova`, 22 primitives) + RTK Query (`claimsApi.ts`) + React Hook Form + Zod (`claimSchemas.ts`) foundation passing `oxlint` (`0` errors), `vitest` (`3/3`), and `tsc -b && vite build` (`1.55s`) (`8420230`).

---

## Entry 6 — Phase 5: Adjuster Workbench UI Components & Component Tests

**Context**: Building the full master-detail Adjuster Workbench (`TopHeaderBar`, `CaseloadKpiStrip`, `FilterBar`, `CaseloadQueue`, `ClaimDetailPane`, `ExposureMeterCard`, `TimelineAuditTab`, `DocumentsTab`, `RepairerCommsTab`, `NewClaimModal`) using `shadcn/ui` Base UI primitives, RTK Query, React Hook Form, and Zod.

- **What AI Proposed**:
  - Initially used `z.coerce.number()` in Zod schemas, `new Date()` inline inside `NewClaimModal` `defaultValues`, `setState` inside `useEffect` for toggling `pollingInterval`, and relative `/api/v1` `baseUrl` in `claimsApi.ts`.

- **Developer Direction, Challenge & Override**:
  - **Enforced phase-gate documentation sync**: Prior to Phase 5, developer caught that `README.md`, `AGENTS.md`, and `docs/` were not being kept continuously in sync per phase and mandated explicit Section 6 sync rules in `AGENTS.md` before committing.
  - **Resolved TypeScript 7, React Compiler & Vitest Runtime Issues**:
    - Switched `z.coerce.number()` to `z.number()` + React Hook Form `{ valueAsNumber: true }` for clean TypeScript 7 strict typing across `ExposureMeterCard` and `NewClaimModal`.
    - Fixed `oxlint` React Compiler warnings (`react(purity)` in `NewClaimModal` via lazy `useState` date initialization, and `react(set-state-in-effect)` in `App.tsx` by using `window.setInterval` synchronization calling `refetchClaim()` only when async `SCANNING` / `QUEUED` / `DISPATCHED` items exist).
    - Caught Node `undici` `TypeError: Failed to parse URL from /api/v1/claims/1/status` in `ClaimDetailPane.test.tsx`; configured test-mode `baseUrl` (`http://localhost:5173/api/v1`) in `claimsApi.ts` so `fetchBaseQuery` works identically in Vitest and browser.

- **Outcome**:
  - Complete interactive Adjuster Workbench passing `oxlint` (`0` errors, `0` warnings in app code), `vitest --run` (`3` test files, `7/7` tests including `409 Conflict` recovery and keyboard queue navigation), and `tsc -b && vite build` (`1.12s`). All docs (`README.md`, `AGENTS.md`, `ROADMAP.md`, `AI_WORKING_JOURNAL.md`) synchronized at phase gate (`549722a`).

---

## Entry 7 — Phase 6: Live Full-Stack E2E Browser Verification & Hardening

**Context**: Running the complete stack (`PostgreSQL 19` + `Spring Boot 4.2.0` + `Vite 8.4`) locally and exercising every adjuster workflow in a live browser (`http://localhost:5173`).

- **What AI Proposed**:
  - Assumed `Sort.by("slaDueAt")` and the initial `App.tsx` queue-selection `useEffect` and Base UI `<SelectValue />` defaults would behave seamlessly in live interactive use.

- **Developer Direction, Challenge & Override**:
  - **Caught 4 real issues via live E2E browser verification**:
    1. **Queue Sorting Defect**: Pure `slaDueAt ASC` sorting placed historical `CLOSED`/`REJECTED`/`SETTLED` claims above active `CRITICAL` SLA-breached claims. Updated `ClaimSpecifications` with a SQL `CASE` expression ordering open claims first, then `slaDueAt ASC`, and added an integration test assertion.
    2. **FNOL Auto-Selection Race**: `App.tsx`'s `useEffect` reset `selectedClaimId` back to `items[0].id` while RTK Query was still refetching the queue after `POST /api/v1/claims`. Guarded with `!queueFetching && claimDetail?.id !== selectedClaimId`.
    3. **Base UI Console Accessibility Error**: Rendering `<a>` inside `<Button>` in `DocumentsTab` triggered a Base UI `nativeButton` error; added `nativeButton={false}`.
    4. **Raw `SelectValue` Labels**: Base UI `<SelectValue />` displayed raw values (`"ALL"`, `"9"`) in `FilterBar`, `TopHeaderBar`, `NewClaimModal`, and `RepairerCommsTab`; added explicit label formatters.

- **Outcome**:
  - Re-verified all flows in the live browser with **zero console errors** and **zero failed network requests** (`CLM-UK-2026-0101` over-limit alert, `CLM-US-2026-0201` outbox retry `FAILED` → `DELIVERED` + inbound reply, FNOL creation + auto-selection + `FNOL_RECEIVED` → `UNDER_REVIEW` transition + `Audit Timeline` update).
  - Final post-edit verification passed: `13/13` backend JUnit/MockMvc tests, `oxlint` (`0` errors), `7/7` frontend Vitest tests, and `tsc -b && vite build` (`780ms`).

---

## Entry 8 — Phase 7: Cross-Platform Tooling, Empty-First Seed SQL & Spring Security RBAC

**Context**: Adding Spring Security RBAC (`ADMIN` & `ADJUSTER` roles), moving from pre-seeded startup to an empty-first DB with an on-demand SQL seed endpoint, and making root scripts cross-platform.

- **What AI Proposed**:
  - Initially considered `jjwt-jackson` (`0.13.0`) and `shell: true` in `scripts/run-mvnw.mjs`.

- **Developer Direction, Challenge & Override**:
  - **Directed Empty-First Demo UX + Reviewer Credential Sharing**: Developer required starting fresh DBs empty (`0` claims/users), loading seed SQL on button click, returning Admin credentials once, and letting Admin view/impersonate/share adjuster credentials cleanly without storing plaintext passwords.
  - **Challenged `jjwt-jackson` vs Spring Security Native Nimbus**: Selected `spring-boot-starter-oauth2-resource-server` (`NimbusJwtEncoder` / `NimbusJwtDecoder`) to eliminate Jackson 2/3 conflicts on Spring Boot 4.2.0.
  - **Resolved Cross-Platform & Test Isolation Catches**:
    - Replaced `shell: true` in `scripts/run-mvnw.mjs` with explicit `cmd.exe` / `./mvnw` spawning after Node 24 raised `DEP0190`.
    - Removed stale `target/classes/db/migration/V2__seed_data.sql` (`clean test`) and isolated `SecurityAndBootstrapIntegrationTest` H2 URL (without `DB_CLOSE_DELAY=-1`) so tests verify a genuinely empty DB on boot.

- **Outcome**:
  - `15/15` backend tests passing (`SecurityAndBootstrapIntegrationTest`, `ClaimWorkbenchIntegrationTest`, `ClaimStateMachineTest`, `LiabilityExposureCalculatorTest`, `ClaimsWorkbenchBackendApplicationTests`).
  - Verified against freshly reset `PostgreSQL 19.0`: `initialized: false` before seed → `14` claims + `admin` + `2` adjusters created on `seed-demo` → Admin JWT login → `/api/v1/admin/adjusters` returning `2` adjusters (`9696b50`).

---

## Entry 9 — Phase 8: Frontend Bootstrap Onboarding, Role-Aware Panels & Profile UI

**Context**: Implementing the empty-first onboarding UI, JWT login & profile management, Admin Adjusters management + credential sharing, and dedicated Adjuster view.

- **What AI Proposed**:
  - Initially planned to rely solely on `bootstrapStatus.initialized` to switch between `BootstrapWelcomeScreen` and `LoginScreen` and previously used `<a href="/api/.../download">` for document downloads.

- **Developer Direction, Challenge & Override**:
  - **Caught Post-Seed Unmount UX Race**: In `App.tsx`, invalidating `Bootstrap` right after `seedDemoData()` flips `bootstrapStatus.initialized` to `true`, which would immediately unmount `BootstrapWelcomeScreen` before the user could copy the one-time Admin credentials. Persisted `recentSeedAdminCredentials` in `authSlice` and kept `BootstrapWelcomeScreen` visible until the user clicks `"Log In as Admin"` or `"Enter Credentials Manually"`.
  - **Fixed JWT Download Auth Gap**: Replaced plain `<a href>` document download links in `DocumentsTab.tsx` with authenticated `fetch(..., { headers: { Authorization: Bearer ... } })` → `Blob` download so JWT-protected downloads succeed in the browser.
  - **Added Seamless Evaluator Impersonation Return Flow**: Stored `adminBackup` in `authSlice` (`sessionStorage`) when Admin clicks `"Log In as Adjuster"`, rendering a `"Return to Admin"` banner inside the Adjuster Panel.
  - **Moved Admin Adjuster Filter from Header to FilterBar (Developer Override)**: Developer noted that showing an adjuster dropdown in `TopHeaderBar` looks confusing when logged in as `ADMIN` (since impersonation happens in `AdminAdjustersPanel`). Removed the `Active adjuster` dropdown from `TopHeaderBar.tsx`, added an Admin-only `Filter by adjuster` select into `FilterBar.tsx`, and included `activeAdjuster = 'ALL'` in `workbenchSlice.resetFilters()`.

- **Outcome**:
  - `oxlint` (`0` errors, `0` custom warnings), `vitest --run` (`4` files, `12/12` passing including `AuthAndAdmin.test.tsx` & `store.test.ts`), and `tsc -b && vite build` (`1.29s`).

---

## Entry 10 — Post-Phase 8 Bug Fixes: Profile Scope Isolation, Detail Sync & Filter Edge Cases

**Context**: Addressing a bug found during Admin filter review where opening the Admin `ProfileDialog` while filtering by an adjuster displayed the filtered adjuster's caseload metrics instead of all Admin caseloads, plus auditing and fixing related filter/RBAC/state edge cases.

- **What AI Proposed**:
  - Initially shared a single `useGetWorkbenchSummaryQuery` (`effectiveAdjusterFilter`, `marketFilter`) between `CaseloadKpiStrip` and `ProfileDialog`, initialized `selectedClaimId` to `1` in `workbenchSlice`, and skipped clearing/updating `selectedClaimId` when `claimDetail?.id === selectedClaimId` or when a filter returned 0 claims.

- **Developer Direction, Challenge & Override**:
  - **Caught Admin ProfileDialog Filtered-Scope Bug**: Developer observed that filtering the queue by an adjuster caused Admin's own Profile popup to show only that adjuster's pending/open claims instead of all claims across the platform. Decoupled `ProfileDialog` onto a dedicated `profileSummary` query (`adjuster: 'ALL', marketCode: 'ALL'` for `ADMIN`; `adjuster: user.fullName, marketCode: 'ALL'` for `ADJUSTER`) with an explicit caseload-scope label and clean password-form reset on close.
  - **Fixed Filtered Detail Selection & Initial `403` Edge Cases**: Changed `workbenchSlice` initial `selectedClaimId` from `1` to `null` (avoiding spurious initial `403`s for non-Claim-1 adjusters), and fixed the `App.tsx` selection sync effect so switching filters immediately updates `ClaimDetailPane` to `items[0].id` (or clears to `null` on empty results).
  - **Hardened Modal, Impersonation Return & Backend Summary Filters**: Synced `NewClaimModal` defaults on open and cleared conflicting active filters on create, reset queue filters inside `handleReturnToAdmin`, and updated backend `RepairerMessageRepository` + `WorkbenchSummaryService` + `ClaimSpecifications` so `pendingRepairerCount` filters by `marketCode` and adjuster matching is case-insensitive.

- **Outcome**:
  - `backend:test` (`15/15` passing, including `SecurityAndBootstrapIntegrationTest` combined `adjuster + marketCode` summary test), `oxlint` (`0` errors, `4` pre-existing `shadcn/ui` warnings), `vitest --run` (`4` files, `13/13` passing including `ProfileDialog` global-scope & detail-sync tests), and `tsc -b && vite build` (`1.02s`).

---

## Entry 11 — Phase 9: Live RBAC E2E Browser Verification, Impersonation Transition Polish & Screenshots

**Context**: Reset PostgreSQL 19 via `npm run db:reset`, booted the full stack (`npm run dev`), verified every RBAC, bootstrap, filter, and manual login flow live in a `1440x900` Chromium session on `http://localhost:5173`, captured 6 milestone screenshots into `docs/screenshots/`, and synced project documentation.

- **What AI Proposed**:
  - Initially planned to treat the browser walkthrough purely as read-only verification assuming `invalidateTags` during Admin-to-Adjuster impersonation cleanly transitioned UI state without extra errors.

- **Developer Direction, Challenge & Override**:
  - **Eliminated Cross-Role `403` Transition Flash**: The live E2E run detected a single HTTP `403 Forbidden` on `GET /api/v1/claims/4` when Admin switched from a filtered Marcus Vance view into Sarah Chen's impersonated session via `invalidateTags` before `selectedClaimId` cleared. Updated `AdminAdjustersPanel.handleImpersonate` and `App.handleReturnToAdmin` to dispatch `setSelectedClaimId(null)`, `resetFilters()`, and `claimsApi.util.resetApiState()` on role switch — verified in browser with **0 HTTP errors (`>= 400`)** across all 50 requests and **0 console errors**.
  - **Aligned Impersonation Banner Button on Desktop**: Visual inspection of `05-adjuster-panel.png` showed `"Return to Admin"` wrapping onto a second row because shadcn `Alert` spans full width (`w-full`) by default. Added `w-auto min-w-0 flex-1` on `Alert` and `shrink-0` on the button so the banner stays crisp on one horizontal row at `1440px`, then recaptured `05-adjuster-panel.png`.

- **Outcome**:
  - Live PostgreSQL 19 + Spring Boot `4.2.0` + Vite `8.4.4` browser verification passed all 10 milestones: empty landing (`01-empty-bootstrap.png`), `demo_seed.sql` Admin credentials (`02-admin-credentials.png`), Admin workbench & FilterBar adjuster filter + global `ProfileDialog` (`03-admin-workbench.png`), Adjusters & Access (`04-admin-adjusters.png`), impersonated Sarah Chen panel (`05-adjuster-panel.png`), Profile & Access Scope (`06-profile-dialog.png`), plus manual `sarah.chen` login without Admin controls.
  - Final checks after polish edits: `npm run backend:test` (`15/15` passing in `18.167 s`), `npm run frontend:lint` (`0` errors), `npm run frontend:test` (`4` files, `13/13` passing), and `npm run frontend:build` (`964 ms`).

---

## Entry 12 — Phase 10: Local Browser Documentation Portal (`docs/index.html`), Walkthrough Guide & Final Sync

**Context**: Building an offline-ready local browser documentation hub in `docs/` (without GitHub Pages workflow files, per developer direction), creating `docs/WALKTHROUGH_NOTES.md`, cleaning up inconsistent scaffold READMEs, running final checks, and merging `development` into `main`.

- **What AI Proposed**:
  - Initially planned a standard `docs/index.html` fetching sibling `.md` / `.yaml` files dynamically alongside a GitHub Pages workflow.

- **Developer Direction, Challenge & Override**:
  - **Local-Only `file://` Chrome Opening Without GitHub Pages / Workflows**: Developer clarified that reviewers will open `docs/index.html` directly in local Chrome without deploying GitHub Pages or workflows. Because Chrome blocks `fetch()` across `file://` URLs with CORS errors, created `scripts/build-docs-bundle.mjs` (`npm run docs:bundle`) to generate `docs/docs-bundle.js` synchronously so `docs/index.html` renders all Markdown docs, ADRs, `AI_WORKING_JOURNAL.md`, `AGENTS.md`, OpenAPI Explorer/YAML, inline SVG architecture diagrams, and `docs/screenshots/*.png` lightbox cleanly over `file://` with zero server required.
  - **Cleaned Up Inconsistent Scaffold README**: Developer questioned keeping `frontend/README.md` (default Vite template) while `backend/` had none; removed `frontend/README.md` so documentation remains centralized at root `README.md` + `docs/`.

- **Outcome**:
  - Created `docs/index.html`, `docs/docs-bundle.js`, `scripts/build-docs-bundle.mjs`, and `docs/WALKTHROUGH_NOTES.md`; verified all docs sections, search, SVG diagrams, OpenAPI Explorer, and screenshots lightbox cleanly in the browser (`0` console errors, `0` broken images/links).
  - Final full-stack verification (`npm test`, `npm run frontend:lint`, `npm run build`) passed before merging `development` → `main`.

---

## Three AI-Wrong Moments (Caught & Corrected)

1. **Premature Microservices, Lombok & Fragmented Frontend State (Entries 1–2)**: AI initially proposed splitting a sprint assessment into 4 microservices with Lombok, PostgreSQL 17, and TanStack Query alongside separate UI state. I overrode this to a **Modular Monolith** behind an OpenAPI 3.0.3 contract (`ADR-001`), Lombok-free Java 25 `record`s on **PostgreSQL 19** (`ADR-002`), and unified **Redux Toolkit + RTK Query + React Hook Form + Zod** (`ADR-003`), eliminating distributed transaction complexity and multi-store boilerplate.
2. **Stale Environment Assumptions & Hand-Rolled Scaffolding (Entries 3 & 5)**: AI guessed `4.2.0.RELEASE` instead of Spring Boot `4.2.0`, mounted Postgres 19 at `/var/lib/postgresql/data` instead of `/var/lib/postgresql`, used `TIMESTAMPTZ` (breaking H2 tests), and initially hand-wrote Vite config files instead of using `npx create-vite`. Interrupting to inspect container logs, verify live stable versions, enforce official CLIs (`create-vite`, `shadcn`), and standardize DDL on `TIMESTAMP WITH TIME ZONE` resolved all toolchain failures cleanly.
3. **RBAC Filter Scope, Detail Sync & Cache Leakage Bugs (Entries 9–11)**: AI placed an adjuster switcher in Admin's header bar, reused the queue-filtered `summary` inside Admin's `ProfileDialog` (causing filtered metrics to appear in Admin's own profile overview), initialized `selectedClaimId: 1` (triggering a `403` for non-Claim-1 adjusters), left stale claim details visible across adjuster filters, and used `invalidateTags` instead of `resetApiState()` on impersonation (`403` flash on `/api/v1/claims/4`). Catching these in review and browser E2E testing drove dedicated `profileSummary` isolation, `selectedClaimId: null`, deterministic queue sync, and zero-error (`0` HTTP `>= 400`) role switching.

---

## Closing Reflection

Working with an AI coding agent significantly compressed the mechanical build time across boilerplate scaffolding, Flyway schema migrations, JPA specifications, OpenAPI documentation, and unit/component tests, allowing the sprint to cover production-grade features—optimistic locking, async transactional outbox workers, stateless JWT RBAC, and an offline browser documentation hub—within a tight window. At the same time, AI consistently performed poorly whenever assumptions met real runtime boundaries: newly released toolchains (Spring Boot 4.2 modular starters, PostgreSQL 19 container mounts, TypeScript 7), cross-state UX races (post-seed credential unmounting, filtered `ProfileDialog` scope, impersonation cache bleed), and shortcutting standard CLI scaffolds. Establishing hard phase gates—explicitly requiring online version checks, isolated automated tests (`15` backend + `13` frontend), live browser verification after every major shift, and synchronous documentation updates in `AGENTS.md`—turned AI speed into verifiable engineering quality. Most importantly, treating every AI suggestion as an untrusted draft to challenge and verify, rather than accept verbatim, was what kept the architecture cohesive and free of silent integration debt.




