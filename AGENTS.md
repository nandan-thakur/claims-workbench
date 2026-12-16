# AGENTS.md — ProtectYou Insurance Claims Workbench

Guidance for AI coding agents and developers working in `claims-workbench/`.

---

## 1. Repository Layout

- `package.json` — Root npm workspace (`"workspaces": ["frontend"]`) and unified command surface for PostgreSQL, backend, and frontend.
- `docker-compose.yml` — PostgreSQL 19 Alpine (`protectyou-claims-db`) with persistent volume `protectyou_pgdata`.
- `docs/` — Single source of truth for all project documentation:
  - `docs/contracts/openapi.yaml` — OpenAPI 3.0.3 API contract between frontend and backend.
  - `docs/ARCHITECTURE.md` — Domain model, state machine, sync/async boundaries, and failure modes.
  - `docs/adr/` — Architecture Decision Records (`ADR-001` through `ADR-004`).
  - `docs/ROADMAP.md` — Prioritized backlog and known sprint trade-offs.
  - `docs/AI_WORKING_JOURNAL.md` — Mandatory log of AI direction, challenges, overrides, and reflections.
- `backend/` — Java 25 + Spring Boot 4.2.0 modular monolith (Maven Wrapper).
- `frontend/` — Vite + React 19 + TypeScript + Tailwind CSS + `shadcn/ui` + Redux Toolkit (RTK Query) + React Hook Form + Zod.

---

## 2. Standard Commands (Run From `claims-workbench/`)

- **Database**: `npm run db:up` | `npm run db:down` | `npm run db:reset` | `npm run db:logs`
- **Backend**: `npm run backend:dev` | `npm run backend:test` | `npm run backend:build`
- **Frontend**: `npm run frontend:dev` | `npm run frontend:test` | `npm run frontend:build` | `npm run frontend:lint`
- **Full Stack**: `npm test` | `npm run build`

---

## 3. Backend Engineering Rules (`backend/`)

- **Java 25 + Spring Boot 4.2.x**:
  - Do **not** add Lombok. Use Java `record`s for DTOs and explicit constructors/getters/setters on JPA entities.
  - Use Spring Boot 4 modular starters explicitly (`spring-boot-starter-flyway` + `flyway-database-postgresql`, `springdoc-openapi-starter-webmvc-ui` 3.x).
  - Never use removed Flyway 10/11 properties (such as `spring.flyway.clean-on-validation-error`).
- **Contract & Error Handling**:
  - Keep REST controllers, DTOs, and enums strictly aligned with `docs/contracts/openapi.yaml`.
  - Return **RFC 7807 `ProblemDetail`** from `GlobalExceptionHandler` (`400`, `404`, `409`, `422`).
  - All `PATCH` endpoints must require `version` and enforce `@Version` optimistic locking; return `409 Conflict` including `currentVersion` and `currentStatus`.
- **Transactions, Audit & Async**:
  - Every claim mutation (`ClaimService`, `DocumentService`, `RepairerMessageService`) must execute in `@Transactional` and append an immutable `ClaimEvent`.
  - Document scanning (`SCANNING` → `VERIFIED` | `QUARANTINED`) and partner repairer dispatch (`QUEUED` → `DISPATCHED` → `DELIVERED` | `FAILED`) run asynchronously via `@Async` without blocking HTTP request threads (`202 Accepted`).
- **Migrations**:
  - Never edit an already-applied Flyway migration; add a new `V{n}__description.sql` file instead.

---

## 4. Frontend Engineering Rules (`frontend/`)

- **Stack**: Vite + React 19 + TypeScript + Tailwind CSS + `shadcn/ui` + Redux Toolkit (RTK Query) + React Hook Form + Zod.
- **`shadcn/ui` Conventions**:
  - Compose existing `src/components/ui/*` primitives (`Button`, `Card`, `Badge`, `Tabs`, `Select`, `Input`, `ToggleGroup`, `Dialog`, `AlertDialog`, `Alert`, `Progress`, `Skeleton`, `Empty`, `Spinner`, `Field`, `Tooltip`, `Sonner`) rather than building raw HTML/div substitutes.
  - Use semantic design tokens (`bg-background`, `text-muted-foreground`, `bg-primary`, `border-border`, `text-destructive`) — avoid hardcoded utility color overrides unless semantically required for domain status badges.
  - Use `flex`/`grid` with `gap-*` (avoid `space-x-*`/`space-y-*`), `size-*` for equal width/height, `cn()` for conditional classes, and `FieldGroup` + `Field` for forms.
  - Always include `DialogTitle`/`AlertDialogTitle` (use `sr-only` if hidden) and `TabsTrigger` inside `TabsList`.
- **Resilience & State**:
  - Use **RTK Query** (`createApi` + tag invalidation) for server state and caching, avoiding manual `fetch`/`useEffect` boilerplate.
  - Use **React Hook Form + Zod** (`@hookform/resolvers/zod`) for all form validation (FNOL intake, exposure adjustments, transition reasons, repairer messages).
  - Surface `409 Conflict` stale-version errors explicitly with a recovery action to refresh the latest claim.
  - Use RTK Query `pollingInterval` while any claim document is `SCANNING` or any repairer message is `QUEUED` or `DISPATCHED`.

---

## 5. Git & AI Working Journal Discipline

- Keep `main` clean with logical, phase-scoped commits.
- Never commit `.env`, credentials, `node_modules/`, `backend/target/`, or uploaded files in `backend/data/uploads/`.
- Update `docs/AI_WORKING_JOURNAL.md` at the completion of every phase with concrete architectural choices, AI corrections/overrides, and test findings.
