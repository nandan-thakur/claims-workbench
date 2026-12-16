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

## Entry 3 — Phase 1 Scaffolding & Contract Verification

*(To be updated as Phase 2 Backend and Phase 3 Frontend are implemented, capturing build errors, test discoveries, UI critiques, and code-level overrides.)*
