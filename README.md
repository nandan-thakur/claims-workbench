# ProtectYou Insurance — Claims Workbench

A unified **Claims Workbench** built for **ProtectYou Insurance** (Chubb Engineering Center of Innovation Take-Home Assessment). It consolidates caseload triage, claim lifecycle governance, liability exposure tracking, document handling, and partner repairer communication across **six international markets** (`UK`, `US`, `DE`, `SG`, `AU`, `JP`) for **Motor** and **Property** lines of business.

---

## Project Status

- **Phase 1 ✅ — Workspace, Infrastructure & Contract**: Root npm workspace, Docker Compose PostgreSQL, OpenAPI 3.0.3 contract, ADRs, roadmap, and AI Working Journal (`c3cbbc9`).
- **Phase 2 ✅ — Backend Foundation & Migrations**: Java 25 + Spring Boot 4.2.0 + Maven Wrapper + Flyway 12 (`V1` schema + `V2` 6-market seed) verified against PostgreSQL 19 (`1290f44`).
- **Phase 3 ✅ — Backend Domain, Async Workers, REST API & Tests**: Full OpenAPI REST endpoints, state machine, exposure calculator, `@Version` optimistic locking, `@Async` document scan & repairer outbox workers, and `13/13` passing unit/MockMvc tests (`66e7344`).
- **Phase 4 ✅ — Frontend Foundation**: Official `create-vite` (`react-ts`) scaffold, `shadcn/ui` (`base-nova`, 22 primitives), Redux Toolkit (RTK Query), React Hook Form + Zod, and Vitest (`3/3` passing) + `tsc -b && vite build` (`8420230`).
- **Phase 5 ✅ — Frontend Claims Workbench UI**: Multi-pane workbench shell, market switcher, FNOL intake drawer, claim detail & status transitions, coverage/exposure inspector, document upload & scan polling, and repairer dispatch (`549722a`).
- **Phase 6 ✅ — Full-Stack E2E Browser Verification & Hardening**: Verified live PostgreSQL 19 + Spring Boot 4.2.0 + Vite flows (`29cc3b2`).
- **Phase 7 ✅ — Cross-Platform Scripts, Empty-First Seed SQL & Spring Security RBAC**: Added `scripts/run-mvnw.mjs` & `scripts/dev-all.mjs`, moved demo seed into on-demand `db/seed/demo_seed.sql`, added stateless JWT auth (`ADMIN` & `ADJUSTER` roles), admin adjuster management/impersonation/credential reset, row-level claim RBAC, and `15/15` passing backend tests (`9696b50`).
- **Phase 8 ✅ — Frontend Empty-First Bootstrap, Auth & Role-Aware Panels**: Built `BootstrapWelcomeScreen`, `LoginScreen`, `ProfileDialog` (with password rotation), `AdminAdjustersPanel` (view/create adjusters, share reviewer credentials, "Log In as Adjuster" impersonation), Admin adjuster filtering in `FilterBar`, JWT-authenticated Blob document downloads, and post-phase edge-case fixes (`9e238b9`, `31a92c9`, `92185cc`).
- **Phase 9 ✅ — Live RBAC E2E Browser Verification & Fresh Screenshots**: Verified empty-first `db:reset` onboarding → `demo_seed.sql` → Admin Console & FilterBar adjuster filter → `ProfileDialog` global scope → `Adjusters & Access` credential sharing & Sarah Chen impersonation (`0` console errors, `0` HTTP `>= 400` errors after `resetApiState()` fix) → manual adjuster login, captured 6 screenshots in `docs/screenshots/`, and confirmed `15/15` backend tests + `13/13` Vitest tests + `0` `oxlint` errors + `vite build` (`173d085`).
- **Phase 10 ✅ — Local Browser Documentation Portal, Walkthrough Notes & Hygiene**: Built offline-capable [`docs/index.html`](docs/index.html) (`docs/docs-bundle.js` via `npm run docs:bundle`) + [`docs/WALKTHROUGH_NOTES.md`](docs/WALKTHROUGH_NOTES.md) so the full repository documentation, screenshots, SVG architecture diagrams, OpenAPI explorer, ADRs, and AI Working Journal can be opened directly in Chrome via `file://` without a server; removed unused `create-vite` template `frontend/README.md` for workspace consistency.

---

## Technology Stack

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Backend** | Java 25 (`OpenJDK 25.0.5.1`) + Spring Boot `4.2.0` (Maven Wrapper) | First-class Java 25 support, modular starters (`webmvc`, `flyway`), strong transactional & validation ecosystem; zero Lombok (uses Java `record`s) |
| **Database** | PostgreSQL `19.0` (`postgres:19-alpine` via Docker Compose) + Flyway `12.11.0` | Production-grade relational ACID guarantees, `NUMERIC(14,2)` precision, deterministic SQL migrations |
| **API Contract** | OpenAPI 3.0.3 (`springdoc-openapi` `3.3.0`) + RFC 7807 `ProblemDetail` | Explicit frontend/backend team boundary with structured `409 Conflict` version metadata & `422` business-rule errors |
| **Frontend** | Vite `8.4.4` + React `19.3.1` + TypeScript `7.0.2` + Tailwind CSS v4 + `shadcn/ui` (`4.24.1`) | Fast HMR SPA with accessible Base UI primitives and semantic design tokens |
| **State & Forms** | Redux Toolkit + RTK Query (`2.16.0`), React Hook Form (`7.93.0`), Zod (`4.6.7`) | Minimal boilerplate server cache + tag invalidation + UI state in one store, with schema-validated forms |
| **Quality & Testing** | JUnit 5 + MockMvc + H2 test profile; `oxlint` (`1.97.0`) + Vitest (`5.1.2`) + Testing Library | Fast isolated test pyramid across backend domain/API and frontend state/components |
| **Workspace** | Root `package.json` (npm workspaces) | Single command surface from repo root for database, backend, and frontend workflows |

---

## Repository Structure

```text
claims-workbench/
├── AGENTS.md                    # Agent/developer rules & phase-gate docs sync protocol
├── package.json                 # Root npm workspace & orchestration scripts
├── docker-compose.yml           # PostgreSQL 19 Alpine container (/var/lib/postgresql) & volume
├── .env.example                 # Local environment configuration template
├── scripts/                     # Cross-platform Node runners (`run-mvnw.mjs`, `dev-all.mjs`, `build-docs-bundle.mjs`)
├── backend/                     # Java 25 + Spring Boot 4.2.0 modular monolith (Phases 2–3, 7 ✅)
│   ├── mvnw / mvnw.cmd
│   ├── pom.xml
│   ├── src/
│   │   ├── main/java/com/protectyou/claims/   # api, bootstrap, claim, claimant, common, config, document, market, policy, repairer, security
│   │   ├── main/resources/db/migration/       # V1__init_schema.sql, V2__security_users.sql
│   │   ├── main/resources/db/seed/            # demo_seed.sql (loaded on-demand via /api/v1/bootstrap/seed-demo)
│   │   └── test/                              # Unit & MockMvc integration tests (15 tests)
├── frontend/                    # Vite + React 19 + shadcn/ui + RTK Query + RHF + Zod (Phases 4–5, 8 ✅)
│   ├── components.json
│   └── src/
│       ├── components/
│       │   ├── ui/              # 22 shadcn/ui primitives (Base UI)
│       │   ├── admin/           # AdminAdjustersPanel (manage/impersonate/share credentials)
│       │   ├── auth/            # BootstrapWelcomeScreen, LoginScreen, ProfileDialog
│       │   ├── layout/          # TopHeaderBar, CaseloadKpiStrip
│       │   ├── queue/           # FilterBar, CaseloadQueue
│       │   └── detail/          # ClaimDetailPane, ExposureMeterCard, TimelineAuditTab, DocumentsTab, RepairerCommsTab, NewClaimModal
│       ├── schemas/             # Zod validation schemas (claimSchemas, authSchemas)
│       ├── store/               # Redux store, authSlice, workbenchSlice, claimsApi (RTK Query)
│       ├── types/               # OpenAPI-aligned TypeScript types
│       ├── utils/               # Multi-currency, date & SLA formatters
│       └── __tests__/           # Vitest unit & component tests (13 tests)
└── docs/
    ├── index.html               # Local browser documentation portal (open directly in Chrome via file://)
    ├── docs-bundle.js           # Offline doc bundle generated via `npm run docs:bundle`
    ├── WALKTHROUGH_NOTES.md     # 15-20m demo script & panel Q&A guide
    ├── ARCHITECTURE.md          # Domain model, sync/async flows & failure handling
    ├── AI_WORKING_JOURNAL.md    # Mandatory log of AI proposals vs developer overrides
    ├── ROADMAP.md               # Prioritized backlog, phase progress & known gaps
    ├── TECH_STACK_AND_LIBRARIES.md # Starter vs added libraries & rationale (backend/frontend)
    ├── contracts/
    │   └── openapi.yaml         # Shared REST API contract (OpenAPI 3.0.3)
    ├── screenshots/             # Verified E2E RBAC & workbench screenshots (01..06 PNGs)
    └── adr/                     # Architecture Decision Records (ADR-001 to ADR-005)
```

---

## Prerequisites

- **Java**: OpenJDK 25 (on Windows, ensure `JAVA_HOME` points to JDK 25, e.g., `C:\Program Files\Eclipse Adoptium\jdk-25.0.5.10002-hotspot`)
- **Node.js**: v22+ (tested on `v24.19.0` / `npm 11.5.2`)
- **Docker**: Docker Desktop / Docker Compose v2

---

## Running Locally

### 1. Copy Environment Defaults & Install Workspace Dependencies

- **macOS / Linux (bash/zsh)**:
  ```bash
  cp .env.example .env
  npm install
  ```
- **Windows (PowerShell)**:
  ```powershell
  Copy-Item .env.example .env
  npm install
  ```

### 2. Start PostgreSQL 19

```bash
npm run db:up
```

### 3. Start the Application

#### Option A — Run Full Stack Together (Recommended)

Starts both the Spring Boot 4 backend and Vite frontend concurrently (cross-platform via `scripts/dev-all.mjs`):

```bash
npm run dev
```

Once both servers are ready, open the workbench in your browser:

- **Frontend UI (Claims Workbench)**: `http://localhost:5173`
- **Backend API Base**: `http://localhost:8080`
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`
- **Health Check**: `http://localhost:8080/actuator/health`
- **Bootstrap Status**: `http://localhost:8080/api/v1/bootstrap/status`

#### Option B — Run Backend and Frontend Manually (Two Terminals)

1. **Terminal 1 — Start the Spring Boot 4 backend** (cross-platform via `scripts/run-mvnw.mjs` on port `8080`):
   ```bash
   npm run backend:dev
   ```
   - Backend API: `http://localhost:8080`
   - Health Check: `http://localhost:8080/actuator/health`
   - Bootstrap Status: `http://localhost:8080/api/v1/bootstrap/status`
   - Swagger UI: `http://localhost:8080/swagger-ui.html`
   - OpenAPI JSON: `http://localhost:8080/v3/api-docs`

2. **Terminal 2 — Start the Vite frontend** (proxies `/api` and `/actuator` to `:8080`):
   ```bash
   npm run frontend:dev
   ```
   - **Frontend UI (Claims Workbench)**: `http://localhost:5173`

### 4. First-Run Onboarding & Demo Data

1. Open **`http://localhost:5173`** in your browser. On a fresh database, the workbench displays the empty onboarding welcome screen (`BootstrapWelcomeScreen`).
2. Click **Load Initial Demo Data** to populate `demo_seed.sql` (markets, policies, sample claims, admin account, and two adjuster accounts) and reveal the generated Admin credentials.
3. Sign in with the Admin credentials to view/manage adjusters in **Adjusters & Access**, copy/share adjuster credentials, or click **Log In as Adjuster** to impersonate an adjuster workspace.

### 5. Database Management & Resetting the DB

To wipe all PostgreSQL data (`protectyou_pgdata` volume) and reset the database back to the clean empty onboarding state:

```bash
npm run db:reset
```

> **Note**: `npm run db:reset` runs `docker compose down -v && docker compose up -d --wait postgres`. Restart the backend (`npm run backend:dev` or `npm run dev`) afterward if it was already running so Flyway re-runs `V1__init_schema.sql` and `V2__security_users.sql` on the fresh database.

Other database helper commands:

- **Stop PostgreSQL container (preserve data)**:
  ```bash
  npm run db:down
  ```
- **Follow PostgreSQL logs**:
  ```bash
  npm run db:logs
  ```

### 6. Automated Tests & Builds

Run all backend and frontend checks from the repository root:

```bash
npm test
npm run build
```

Or run individual checks:

```bash
npm run backend:test
npm run backend:build
npm run frontend:lint
npm run frontend:test
npm run frontend:build
npm run docs:bundle
```

### 7. Browse Complete Documentation Offline in Chrome

Open [`docs/index.html`](docs/index.html) directly in Chrome (via `file://` — zero server or GitHub Pages setup required) to browse all documentation, SVG architecture diagrams, interactive `OpenAPI 3.0.3` endpoints, ADRs, `AI_WORKING_JOURNAL.md`, `AGENTS.md`, and the 6 live application screenshots side by side. If any Markdown/OpenAPI file changes, refresh the offline bundle with:

```bash
npm run docs:bundle
```

---

## Key Design Decisions, Known Gaps & Next Steps

- **Key Design Decisions**: Contract-first OpenAPI 3.0.3 boundary (`ADR-001`), Java 25 + Spring Boot 4.2.0 without Lombok + PostgreSQL 19 + Flyway 12 (`ADR-002`), Vite 8 + React 19 + `shadcn/ui` + RTK Query + React Hook Form + Zod (`ADR-003`), `@Version` `409 Conflict` optimistic locking + `@Async` `afterCommit()` transactional outbox (`ADR-004`), and stateless Spring Security JWT RBAC with empty-first on-demand demo seeding (`ADR-005`).
- **Known Gaps & What to Tackle Next**: Local Spring Security BCrypt/JWT RBAC instead of external enterprise OIDC federation, in-process `@Async` workers instead of an external broker/SKIP LOCKED poller, local disk uploads instead of S3/Blob storage, and static FX rates. See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the prioritized P1/P2 plan.

---

## Documentation Index

- **Local Documentation Portal (Open in Chrome)**: [`docs/index.html`](docs/index.html)
- **Walkthrough & Demo Script**: [`docs/WALKTHROUGH_NOTES.md`](docs/WALKTHROUGH_NOTES.md)
- **Agent & Phase-Gate Instructions**: [`AGENTS.md`](AGENTS.md)
- **Architecture & Failure Modes**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **API Contract (OpenAPI 3.0.3)**: [`docs/contracts/openapi.yaml`](docs/contracts/openapi.yaml)
- **Architecture Decision Records**: [`docs/adr/`](docs/adr/)
  - [ADR-001: Modular Monolith & Contract-First OpenAPI Boundary](docs/adr/ADR-001-modular-monolith-and-openapi-contract.md)
  - [ADR-002: Java 25, Spring Boot 4.2.0 & Dockerized PostgreSQL 19](docs/adr/ADR-002-java25-spring-boot4-and-postgres.md)
  - [ADR-003: Vite + React + TypeScript + `shadcn/ui` + RTK Query + RHF + Zod](docs/adr/ADR-003-vite-react-typescript-workbench.md)
  - [ADR-004: Sync vs. Async Boundaries & Failure Resilience](docs/adr/ADR-004-sync-vs-async-and-failure-resilience.md)
  - [ADR-005: Spring Security 7 Stateless JWT RBAC & Empty-First Bootstrap](docs/adr/ADR-005-spring-security-jwt-rbac-and-bootstrap.md)
- **Roadmap & Known Gaps**: [`docs/ROADMAP.md`](docs/ROADMAP.md)
- **Tech Stack & Library Inventory**: [`docs/TECH_STACK_AND_LIBRARIES.md`](docs/TECH_STACK_AND_LIBRARIES.md)
- **AI Working Journal (Mandatory)**: [`docs/AI_WORKING_JOURNAL.md`](docs/AI_WORKING_JOURNAL.md)
