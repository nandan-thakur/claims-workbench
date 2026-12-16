# Presentation & Panel Walkthrough Guide

Structured **15–20 minute walkthrough** for demonstrating the **ProtectYou Insurance Claims Workbench** locally, along with anticipated panel questions and architectural trade-off notes.

---

## 1. Local Demo Setup (2 Minutes Before Walkthrough)

Run these commands from `claims-workbench/`:

```bash
# 1. Reset PostgreSQL 19 cleanly back to the empty onboarding state
npm run db:reset

# 2. Start Spring Boot 4 (port 8080) + Vite React (port 5173) together
npm run dev
```

Verify ready endpoints:
- **Claims Workbench UI**: `http://localhost:5173`
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **Health Check**: `http://localhost:8080/actuator/health`

---

## 2. Live Walkthrough Script (6 Milestones)

### Step 1 — Empty-First Database & Onboarding (`01-empty-bootstrap.png`)
- Open `http://localhost:5173`. Explain why a fresh deployment boots with an **empty PostgreSQL 19 schema** (`V1__init_schema.sql`, `V2__security_users.sql`) and **zero pre-seeded users or credentials** in migrations or Git.
- Point out `GET /api/v1/bootstrap/status` returning `initialized: false`.

### Step 2 — On-Demand SQL Demo Bootstrap (`02-admin-credentials.png`)
- Click **Load Initial Demo Data** (`POST /api/v1/bootstrap/seed-demo`).
- Highlight that `DemoSeedService` atomically executes `db/seed/demo_seed.sql` (6 markets, policies, repairers, 14 realistic claims) and provisions 1 `ADMIN` + 2 `ADJUSTER` accounts (`Sarah Chen`, `Marcus Vance`) with **BCrypt-hashed** credentials.
- Point out the **one-time Admin Credentials Issued** card and click **Log In as Admin** (`POST /api/v1/auth/login` -> HS256 JWT).

### Step 3 — Admin Console, Multi-Market Queue & FilterBar (`03-admin-workbench.png`)
- Point out the 4 KPI cards normalized to USD (`Open Caseload: 11`, `SLA Breached / At Risk: 4 / 2`, `Net Liability Exposure: $314,252.00`, `Repairer Outbox Attention: 1`) alongside local currencies (`GBP`, `USD`, `SGD`, `JPY`, `EUR`, `AUD`) in the queue.
- Show **Filter by adjuster** inside `FilterBar` (moved out of the header so Admin triage stays inside filters): select `Marcus Vance` -> left queue narrows (`7` claims) and right detail pane switches cleanly (`CLM-US-2026-0202`).
- Open Admin's **Profile** dialog while filtered to `Marcus Vance` -> highlight **Platform-Wide Caseload Overview** still shows all `11` open claims globally rather than narrowing to the filter.

### Step 4 — Admin Adjusters & Reviewer Credential Sharing (`04-admin-adjusters.png`)
- Switch to **Adjusters & Access** (`GET /api/v1/admin/adjusters`) showing per-adjuster live caseload metrics.
- Demonstrate how an evaluation panel can inspect RBAC either way:
  1. **Issue / Share Credentials** -> one-time copyable temporary password bundle (`POST /api/v1/admin/adjusters/{id}/reset-password`).
  2. **Log In as Adjuster** -> instant impersonation JWT carrying `impersonatedBy: "admin"`.

### Step 5 — Scoped Adjuster Panel, Reserve Guardrails & Async Workflows (`05-adjuster-panel.png`)
- Impersonate **Sarah Chen**. Show:
  - Single-row **Admin Impersonation Active** banner with **Return to Admin**.
  - Strictly scoped queue (`7` claims, no **Adjusters & Access** tab, no **Filter by adjuster** dropdown, backend `403 Forbidden` if requesting Marcus Vance's claim).
  - Reserve guardrail on `CLM-UK-2026-0101` (`£48,500` gross > `£45,000` limit -> over-limit warning).
  - **Audit Timeline** (`ClaimEvent`), **Documents** (`202 Accepted` upload + async scan polling + JWT Blob download), and **Repairer Comms** (`Transactional Outbox` `QUEUED -> DISPATCHED -> FAILED/DELIVERED` + one-click retry).
  - `@Version` **409 Conflict** optimistic locking handling.

### Step 6 — Profile, Password Rotation & Manual Adjuster Login (`06-profile-dialog.png`)
- Open **Profile** (`ProfileDialog`) to show `Admin Impersonation Session` notice, assigned markets, and **My Caseload Overview**.
- Click **Return to Admin**, sign out, and manually log in on `LoginScreen` as `sarah.chen` using the temporary password issued in Step 4.

---

## 3. Anticipated Panel Questions ("Why Not X?")

| Question | Decision & Reasoning | Reference |
| :--- | :--- | :--- |
| **Why Modular Monolith instead of Microservices?** | Tight ACID invariants (`Claim` + `ClaimEvent` + `RepairerMessage` outbox) in one transaction with zero distributed 2PC/Saga overhead during a 2–3h sprint; domain packages (`claim`, `document`, `repairer`, `security`) remain cleanly extractable later. | [ADR-001](docs/adr/ADR-001-modular-monolith-and-openapi-contract.md) |
| **Why Java 25 without Lombok?** | Avoids annotation-processor bytecode lag on newly released OpenJDK 25; Java `record`s handle immutable API DTOs cleanly with zero extra build magic. | [ADR-002](docs/adr/ADR-002-java25-spring-boot4-and-postgres.md) |
| **Why Redux Toolkit + RTK Query instead of TanStack Query?** | Keeps API server cache (tag invalidation, polling, `409`/`401` handling), JWT auth session, and UI workbench state in one typed Redux store with less custom wiring. | [ADR-003](docs/adr/ADR-003-vite-react-typescript-workbench.md) |
| **Why `@Async` + `afterCommit()` instead of Kafka/RabbitMQ right now?** | Durable state lives in PostgreSQL (`scan_status`, `dispatch_status`); `afterCommit()` prevents reading uncommitted rows, and failed dispatches expose retry metadata. Moving to `SKIP LOCKED` or Kafka is a clean P1 swap behind the service boundary. | [ADR-004](docs/adr/ADR-004-sync-vs-async-and-failure-resilience.md) |
| **Why local BCrypt/JWT + on-demand seed instead of OIDC?** | Preserves frictionless local evaluator setup (`npm run db:reset` + 1 click) with real BCrypt + stateless HS256 JWT + `CurrentUserService` row-level enforcement, swappable for enterprise Entra ID / OIDC in P1. | [ADR-005](docs/adr/ADR-005-spring-security-jwt-rbac-and-bootstrap.md) |
