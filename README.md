# ProtectYou Insurance — Claims Workbench

A unified **Claims Workbench** built for **ProtectYou Insurance** (Chubb Engineering Center of Innovation Take-Home Assessment). It consolidates caseload triage, claim lifecycle governance, liability exposure tracking, document handling, and partner repairer communication across **six international markets** (`UK`, `US`, `DE`, `SG`, `AU`, `JP`) for **Motor** and **Property** lines of business.

---

## Project Status

- **Phase 2 (Current)**: Backend foundation (`backend/` — Java 25 + Spring Boot 4.2.0 + Flyway 11 + PostgreSQL 19).
- **Phase 3 (Next)**: Backend domain logic, REST controllers & integration tests.
- **Phase 4–5 (Planned)**: Frontend implementation (`frontend/` — Vite + React 19 + TypeScript + `shadcn/ui` + Redux Toolkit / RTK Query + React Hook Form + Zod).

---

## Technology Stack

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Backend** | Java 25 + Spring Boot 4.2.0 (Maven Wrapper) | First-class Java 25 support, modular starters, strong transactional & validation ecosystem |
| **Database** | PostgreSQL 19 (via Docker Compose) + Flyway 11 | Production-grade relational ACID guarantees, native numeric precision, deterministic SQL migrations |
| **API Contract** | OpenAPI 3.0.3 (`springdoc-openapi` 3.3.0) + RFC 7807 `ProblemDetail` | Enables independent frontend/backend development against a shared explicit contract |
| **Frontend** | Vite + React 19 + TypeScript + `shadcn/ui` + RTK Query + React Hook Form + Zod | Fast SPA build/HMR, consistent accessible design system, low-boilerplate server cache & schema-validated forms |
| **Monorepo Orchestration** | Root `package.json` (npm workspaces) | Single command surface from repo root for database, backend, and frontend workflows |

---

## Repository Structure

```text
claims-workbench/
├── package.json                 # Root npm workspace & orchestration scripts
├── docker-compose.yml           # PostgreSQL 17 Alpine container & volume
├── .env.example                 # Local environment configuration template
├── backend/                     # Java 25 + Spring Boot 4 service (Phase 2)
├── frontend/                    # Vite + React + TypeScript SPA (Phase 3)
└── docs/
    ├── ARCHITECTURE.md          # Domain model, sync/async flows & failure handling
    ├── AI_WORKING_JOURNAL.md    # Mandatory log of AI direction, overrides & critiques
    ├── ROADMAP.md               # Prioritized backlog, known gaps & next steps
    ├── contracts/
    │   └── openapi.yaml         # Shared REST API contract (OpenAPI 3.0.3)
    └── adr/                     # Architecture Decision Records (ADR-001 to ADR-004)
```

---

## Prerequisites

- **Java**: OpenJDK 25
- **Node.js**: v22+ (tested on v24.19.0 / npm 11.5.2)
- **Docker**: Docker Desktop / Docker Compose v2

---

## Running Locally (Target Workflow)

> **Note:** `backend/` and `frontend/` are currently empty scaffolding awaiting Phase 2 and Phase 3 implementation.

1. **Copy environment defaults**:
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Start PostgreSQL**:
   ```powershell
   npm run db:up
   ```
3. **Start the Spring Boot 4 backend** (once Phase 2 is implemented):
   ```powershell
   npm run backend:dev
   ```
4. **Install workspace dependencies & start the Vite frontend** (once Phase 3 is implemented):
   ```powershell
   npm install
   npm run frontend:dev
   ```
5. **Run all tests**:
   ```powershell
   npm test
   ```

---

## Documentation Index

- **Architecture & Failure Modes**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **API Contract (OpenAPI 3.0.3)**: [`docs/contracts/openapi.yaml`](docs/contracts/openapi.yaml)
- **Architecture Decision Records**: [`docs/adr/`](docs/adr/)
  - [ADR-001: Modular Monolith & Contract-First OpenAPI Boundary](docs/adr/ADR-001-modular-monolith-and-openapi-contract.md)
  - [ADR-002: Java 25, Spring Boot 4 & Dockerized PostgreSQL](docs/adr/ADR-002-java25-spring-boot4-and-postgres.md)
  - [ADR-003: Vite + React + TypeScript + `shadcn/ui` + RTK Query + RHF + Zod](docs/adr/ADR-003-vite-react-typescript-workbench.md)
  - [ADR-004: Sync vs. Async Boundaries & Failure Resilience](docs/adr/ADR-004-sync-vs-async-and-failure-resilience.md)
- **Roadmap & Known Gaps**: [`docs/ROADMAP.md`](docs/ROADMAP.md)
- **AI Working Journal (Mandatory)**: [`docs/AI_WORKING_JOURNAL.md`](docs/AI_WORKING_JOURNAL.md)
