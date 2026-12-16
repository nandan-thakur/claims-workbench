# AI Working Journal — ProtectYou Claims Workbench

> **Purpose**: Mandatory living record of how AI was directed, challenged, and overridden throughout the design and build of the ProtectYou Insurance Claims Workbench.

---

## Entry 1 — Initial Problem Decomposition & Architecture Framing

**Goal**: Translate an intentionally underspecified assessment brief ("modern Claims Workbench for motor and property claims across six markets; backend built by a separate team") into concrete service boundaries, a domain model, and an API contract.

### What AI Proposed
- AI initially suggested a full microservices split (separate Claims, Documents, Notifications, and Policy services) and an embedded H2 file database with Lombok on the backend.

### Direction, Challenge & Overrides
1. **Rejected premature microservices in favor of a Modular Monolith + OpenAPI Contract**:
   - *Reasoning*: Splitting into 4 Spring Boot services in a 2–3 hour sprint creates deployment/transaction overhead without value. However, because the prompt notes the backend is built by a separate team, I required an explicit **OpenAPI 3.0.3 contract (`docs/contracts/openapi.yaml`)** and strict package boundaries (`claim`, `document`, `repairer`, `policy`, `market`) so frontend and backend teams can work in parallel and extract services later if scale demands it.
2. **Overrode embedded H2 default to PostgreSQL via Docker Compose (with Spring Boot 4 + Java 25)**:
   - *Reasoning*: H2 can mask PostgreSQL SQL/locking/type subtleties. Using PostgreSQL 17 via `docker-compose.yml` + Flyway 11 ensures real transactional semantics (`NUMERIC(14,2)`, `TIMESTAMPTZ`, real constraints), while keeping local startup a single `npm run db:up` command.
3. **Rejected Lombok on Java 25**:
   - *Reasoning*: Annotation-processor bytecode tooling frequently lags brand-new JDK releases (`OpenJDK 25`). Using native **Java `record`s** for DTOs and explicit JPA entity constructors/accessors eliminates toolchain fragility.
4. **Enforced Monorepo Workspace & Clean Docs Separation**:
   - *Reasoning*: Consolidated all architecture docs, ADRs, roadmap, OpenAPI contract, and this journal under `docs/`, and added a root `package.json` npm workspace so database, backend, and frontend commands share one consistent entrypoint.

---

## Entry 2 — Sync vs. Async & Failure-Mode Design Decisions

**Goal**: Ensure the design explicitly answers operational resilience questions (stale writes, partial writes, slow downstream repairers).

### What AI Proposed
- AI initially drafted a standard synchronous `POST /messages` endpoint that would call a simulated email sender inline and return `200 OK`.

### Direction, Challenge & Overrides
- **Overrode to Transactional Outbox (`202 Accepted`) + Failure Simulation + Retry**:
  - *Reasoning*: Partner repairer gateways are external dependencies with unpredictable latency and outages. Blocking an adjuster's UI thread or rolling back a claim note because an email gateway timed out is poor architecture. I directed the contract to persist `RepairerMessage` as `QUEUED` atomically alongside a `ClaimEvent`, return `202 Accepted`, dispatch asynchronously (`@Async`), and expose both a `[SIMULATE_FAIL]` test trigger and `POST .../retry` so failure recovery is directly observable in the UI.
- **Required Explicit Optimistic Locking Contract (`409 Conflict` with Server State)**:
  - *Reasoning*: Two adjusters viewing the same claim must never silently overwrite each other's reserve or status changes. Every `PATCH` request carries `version`, and stale writes return RFC 7807 `ProblemDetail` (`409`) including `currentVersion` and `currentStatus` so the frontend can display a recovery banner.

---

## Entry 3 — Phase 2 Stack Alignment, Live PostgreSQL 19 & Spring Boot 4.2.0 Catches

**Goal**: Verify latest stable software versions online, align frontend architecture to Redux Toolkit (RTK Query) + React Hook Form + Zod + `shadcn/ui`, and prove Java 25 + Spring Boot `4.2.0` + PostgreSQL 19 + Flyway 12 boot cleanly.

### Decisions & Overrides
1. **Frontend State & Form Stack Upgrade (`ADR-003` updated)**:
   - Replaced TanStack Query + ad-hoc form state with **Redux Toolkit + RTK Query (`2.16.0`)**, **React Hook Form (`7.93.0`)**, **Zod (`4.6.7`)**, and **`shadcn/ui`** over **Vite (`8.4.4`) + React (`19.3.1`)**.
   - *Reasoning*: RTK Query eliminates manual `fetch`/cache invalidation boilerplate and shares one store with workbench UI state (active adjuster, selected claim, queue filters), while React Hook Form + Zod enforces declarative client validation aligned with OpenAPI constraints.
2. **PostgreSQL 19 & Spring Boot 4.2.0 Verification**:
   - Verified latest stable versions online (`postgres:19-alpine`, `spring-boot-starter-parent:4.2.0`, `springdoc-openapi-starter-webmvc-ui:3.3.0`).

### Real Issues Caught & Fixed
- **Spring Initializr Version Suffix Bug**: `start.spring.io` wrote `<version>4.2.0.RELEASE</version>` into `pom.xml`, which failed resolution on Maven Central (`4.2.0` is the published coordinate). Caught during `./mvnw.cmd test` and corrected.
- **PostgreSQL 19 Docker Mount Breaking Change**: `postgres:19-alpine` exited on startup when mounted at `/var/lib/postgresql/data`, requiring `/var/lib/postgresql` so `pg_ctlcluster`/versioned directories work properly. Inspected `docker logs`, updated `docker-compose.yml`, and verified `healthy` status.
- **Cross-Engine Flyway SQL Compatibility (`TIMESTAMPTZ`)**: `V1__init_schema.sql` initially used PostgreSQL shorthand `TIMESTAMPTZ`, which failed in H2's PostgreSQL-compatibility test profile. Replaced with SQL-standard `TIMESTAMP WITH TIME ZONE` so identical Flyway migrations run cleanly on both PostgreSQL 19 (`V1` + `V2`) and isolated H2 test runs.
- **Local `JAVA_HOME` Mismatch**: Local Windows `JAVA_HOME` pointed to an old `jdk-21` path while OpenJDK `25.0.5.1` (`Temurin`) was installed; explicitly documented and verified `./mvnw.cmd test` and `spring-boot:run` against live PostgreSQL 19 (`/actuator/health` → `UP`).

---

## Entry 4 — Phase 3 Backend Domain, Sync/Async Workers & Integration Tests

**Goal**: Implement the full REST contract (`docs/contracts/openapi.yaml`), claim state machine, liability exposure calculator, optimistic locking, async document scan & repairer outbox workers, and unit/MockMvc test coverage.

### Direction, Overrides & Engineering Decisions
1. **Separated `@Async` Workers + `afterCommit()` Synchronization**:
   - *Decision*: Instead of placing `@Async` methods inside `DocumentService` or `RepairerMessageService` (which bypasses Spring AOP proxies on self-invocation and risks reading uncommitted rows), extracted `DocumentScanWorker` and `RepairerDispatchWorker` as independent beans triggered via `TransactionSynchronizationManager.afterCommit()`.
2. **Spring Boot 4 / Spring Framework 7 Modernization**:
   - Replaced deprecated `PathResource` (flagged by Java 25 `javac`) with `FileSystemResource` for zero-warning compilation.
   - Used RFC 7807 `ProblemDetail` with `HttpStatus.UNPROCESSABLE_CONTENT` (422) for state-machine violations and custom `ConflictException` carrying `currentVersion` + `currentStatus` on `409 Conflict`.
3. **Zero N+1 Hydration with `open-in-view: false`**:
   - Added `@EntityGraph(attributePaths = {"policy", "claimant", "assignedRepairer"})` on `ClaimRepository` queries so detail/queue mapping never triggers lazy-load surprises outside transactions.

### Bugs Caught During Testing
- **Nested JSON ID Match in Integration Test**: `ClaimWorkbenchIntegrationTest.createsFnolClaimAndUpdatesExposureWithOverLimitWarning` initially failed with `404` because greedy regex `.*"id":(\d+).*` matched nested `policy.id` instead of the top-level claim `id`. Replaced with first-match `Pattern.compile("\"id\":(\\d+)")`, bringing all 13 unit and MockMvc tests to green (`0` failures, `0` warnings).

---

## Entry 5 — Phase 4 Frontend Foundation (`create-vite`, `shadcn/ui`, RTK Query, RHF + Zod)

**Goal**: Scaffold the Vite + React 19 + TypeScript frontend using official CLI tooling, install `shadcn/ui` (`base-nova`), configure Redux Toolkit (RTK Query) + React Hook Form + Zod, and verify lint, tests, and production build.

### Direction, Overrides & Engineering Decisions
1. **Standard CLI Scaffolding Over Manual Boilerplate**:
   - Initially drafted `frontend/package.json` manually; overrode this per standard workflow to run `npx create-vite@latest frontend --template react-ts` (`v9.4.1`, bringing `oxlint`, Vite `8.4.4`, React `19.3.1`, TypeScript `7.0.2`) and `npx shadcn@latest init` + `npx shadcn@latest add` (`v4.24.1`, Base UI primitives).
2. **State & Form Architecture (`RTK Query` + `React Hook Form` + `Zod`)**:
   - Configured a unified Redux Toolkit store (`store.ts`, `workbenchSlice.ts`, `claimsApi.ts`) with tag invalidation (`Summary`, `Claims`, `Claim`, `ReferenceData`) and Zod 4 validation schemas (`claimSchemas.ts`).

### Tooling & Compatibility Catches
- **TypeScript 7.0.2 `baseUrl` Removal & `shadcn` Generated Imports**:
  - `typescript-eslint` conflicted with TypeScript 7.0 (`<6.1.0` peer constraint), whereas `create-vite` uses `oxlint` (`1.97.0`), resolving TypeScript `7.0.2` cleanly.
  - `tsc -b` flagged `TS5102` (`baseUrl` removed in TS 7.0); removed `baseUrl` while retaining `paths: { "@/*": ["./src/*"] }`.
  - Discovered `shadcn@4.24.1` generated `import { cn } from "cn"` across `src/components/ui/*.tsx` and `next-themes` inside `sonner.tsx` (a Next.js dependency unused in Vite), plus an unused `React` import in `scroll-area.tsx`. Normalized all UI primitives and verified `oxlint` (`0` errors), `vitest` (`3/3` passing), and `tsc -b && vite build` (`1.55s`).



