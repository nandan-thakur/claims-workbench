# ProtectYou Insurance — Claims Workbench

A unified **Claims Workbench** built for **ProtectYou Insurance** (Chubb Engineering Center of Innovation Take-Home Assessment). It consolidates caseload triage, claim lifecycle governance, liability exposure tracking, document handling, and partner repairer communication across **six international markets** (`UK`, `US`, `DE`, `SG`, `AU`, `JP`) for **Motor** and **Property** lines of business.

---

## Project Status

- **Phase 1 ✅ — Workspace, Infrastructure & Contract**: Root npm workspace, Docker Compose PostgreSQL, OpenAPI 3.0.3 contract, ADRs, roadmap, and AI Working Journal (`c3cbbc9`).
- **Phase 2 ✅ — Backend Foundation & Migrations**: Java 25 + Spring Boot 4.2.0 + Maven Wrapper + Flyway 12 (`V1` schema + `V2` 6-market seed) verified against PostgreSQL 19 (`1290f44`).
- **Phase 3 ✅ — Backend Domain, Async Workers, REST API & Tests**: Full OpenAPI REST endpoints, state machine, exposure calculator, `@Version` optimistic locking, `@Async` document scan & repairer outbox workers, and `13/13` passing unit/MockMvc tests (`66e7344`).
- **Phase 4 ✅ — Frontend Foundation**: Official `create-vite` (`react-ts`) scaffold, `shadcn/ui` (`base-nova`, 22 primitives), Redux Toolkit (RTK Query), React Hook Form + Zod, and Vitest (`3/3` passing) + `tsc -b && vite build` (`8420230`).
- **Phase 6 ✅ — Full-Stack E2E Browser Verification & Hardening**: Verified live PostgreSQL 19 + Spring Boot 4.2.0 + Vite flows (`29cc3b2`).
- **Phase 7 ✅ — Cross-Platform Scripts, Empty-First Seed SQL & Spring Security RBAC**: Added `scripts/run-mvnw.mjs` & `scripts/dev-all.mjs`, moved demo seed into on-demand `db/seed/demo_seed.sql`, added stateless JWT auth (`ADMIN` & `ADJUSTER` roles), admin adjuster management/impersonation/credential reset, row-level claim RBAC, and `15/15` passing backend tests (`9696b50`).
- **Phase 8 ✅ — Frontend Empty-First Bootstrap, Auth & Role-Aware Panels**: Built `BootstrapWelcomeScreen`, `LoginScreen`, `ProfileDialog` (with password rotation), `AdminAdjustersPanel` (view/create adjusters, share reviewer credentials, "Log In as Adjuster" impersonation), JWT-authenticated Blob document downloads, and `11/11` passing Vitest tests (`oxlint` `0` errors, Vite build `1.29s`).
- **Phase 9 (Next)**: Live RBAC E2E browser verification + fresh screenshots into `docs/screenshots/`.
- **Phase 10 (Planned)**: GitHub Pages `docs/index.html` portal, `WALKTHROUGH_NOTES.md`, and merge to `main`.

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
├── backend/                     # Java 25 + Spring Boot 4.2.0 modular monolith (Phases 2–3 ✅)
│   ├── mvnw / mvnw.cmd
│   ├── pom.xml
│   ├── src/
│   │   ├── main/java/com/protectyou/claims/   # api, bootstrap, claim, claimant, common, config, document, market, policy, repairer, security
│   │   ├── main/resources/db/migration/       # V1__init_schema.sql, V2__security_users.sql
│   │   ├── main/resources/db/seed/            # demo_seed.sql (loaded on-demand via /api/v1/bootstrap/seed-demo)
│   │   └── test/                              # Unit & MockMvc integration tests (15 tests)
├── frontend/                    # Vite + React 19 + shadcn/ui + RTK Query + RHF + Zod (Phases 4–5 ✅)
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
│       └── __tests__/           # Vitest unit & component tests (11 tests)
└── docs/
    ├── ARCHITECTURE.md          # Domain model, sync/async flows & failure handling
    ├── AI_WORKING_JOURNAL.md    # Mandatory log of AI proposals vs developer overrides
    ├── ROADMAP.md               # Prioritized backlog, phase progress & known gaps
    ├── TECH_STACK_AND_LIBRARIES.md # Starter vs added libraries & rationale (backend/frontend)
    ├── contracts/
    │   └── openapi.yaml         # Shared REST API contract (OpenAPI 3.0.3)
    └── adr/                     # Architecture Decision Records (ADR-001 to ADR-004)
```

---

## Prerequisites

- **Java**: OpenJDK 25 (on Windows, ensure `JAVA_HOME` points to JDK 25, e.g., `C:\Program Files\Eclipse Adoptium\jdk-25.0.5.10002-hotspot`)
- **Node.js**: v22+ (tested on `v24.19.0` / `npm 11.5.2`)
- **Docker**: Docker Desktop / Docker Compose v2

---

## Running Locally

1. **Copy environment defaults**:
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Start PostgreSQL 19**:
   ```powershell
   npm run db:up
   ```
3. **Start the Spring Boot 4 backend** (cross-platform via `scripts/run-mvnw.mjs` on port `8080`):
   ```powershell
   npm run backend:dev
   ```
   Or start both backend and frontend together:
   ```powershell
   npm run dev
   ```
   - Health check: `http://localhost:8080/actuator/health`
   - Bootstrap status: `http://localhost:8080/api/v1/bootstrap/status`
   - Swagger UI: `http://localhost:8080/swagger-ui.html`
   - OpenAPI JSON: `http://localhost:8080/v3/api-docs`
4. **Install workspace dependencies & start the Vite frontend** (on port `5173`, proxying `/api` to `:8080`):
   ```powershell
   npm install
   npm run frontend:dev
   ```
5. **Run automated tests & checks**:
   ```powershell
   npm run backend:test
   npm run frontend:lint
   npm run frontend:test
   npm run frontend:build
   ```

---

## Key Design Decisions, Known Gaps & Next Steps

- **Key Design Decisions**: Contract-first OpenAPI 3.0.3 boundary (`ADR-001`), Java 25 + Spring Boot 4.2.0 without Lombok + PostgreSQL 19 + Flyway 12 (`ADR-002`), Vite 8 + React 19 + `shadcn/ui` + RTK Query + React Hook Form + Zod (`ADR-003`), and `@Version` `409 Conflict` optimistic locking + `@Async` `afterCommit()` transactional outbox (`ADR-004`).
- **Known Gaps & What to Tackle Next**: Simulated adjuster switcher instead of OIDC/JWT RBAC, in-process `@Async` workers instead of an external broker/SKIP LOCKED poller, local disk uploads instead of S3/Blob storage, and static FX rates. See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the prioritized P1/P2 plan.

---

## Documentation Index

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
