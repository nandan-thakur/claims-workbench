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

