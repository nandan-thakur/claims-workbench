# AGENTS.md — ProtectYou Insurance Claims Workbench

Guidance for AI coding agents and developers working in `claims-workbench/`.

---

## 1. Repository Layout

- `package.json` — Root npm workspace (`"workspaces": ["frontend"]`) and cross-platform orchestration scripts (`scripts/run-mvnw.mjs`, `scripts/dev-all.mjs`, `scripts/build-docs-bundle.mjs`) for PostgreSQL, backend, frontend, and offline docs bundling.
- `docker-compose.yml` — PostgreSQL 19 Alpine (`protectyou-claims-db`, mounted at `/var/lib/postgresql`) with persistent volume `protectyou_pgdata`.
- `docs/` — Single source of truth for all project documentation (kept centralized at root `README.md` + `docs/` rather than per-package scaffold READMEs like `create-vite`'s removed `frontend/README.md`):
  - `docs/index.html` + `docs/docs-bundle.js` — Local-first browser documentation portal (works via Chrome `file://` with zero CORS issues; regenerate bundle with `npm run docs:bundle`).
  - `docs/WALKTHROUGH_NOTES.md` — 15–20 minute presentation script and anticipated panel Q&A.
  - `docs/contracts/openapi.yaml` — OpenAPI 3.0.3 API contract between frontend and backend.
  - `docs/ARCHITECTURE.md` — Domain model, state machine, sync/async boundaries, and failure modes.
  - `docs/adr/` — Architecture Decision Records (`ADR-001` through `ADR-005`).
  - `docs/ROADMAP.md` — Prioritized backlog, phase status, and known sprint trade-offs.
  - `docs/TECH_STACK_AND_LIBRARIES.md` — Complete inventory of starter vs. added backend/frontend libraries and rationale.
  - `docs/AI_WORKING_JOURNAL.md` — Mandatory log of AI proposals vs. developer direction, challenges, overrides, and outcomes.
- `backend/` — Java 25 + Spring Boot 4.2.0 modular monolith (Maven Wrapper).
- `frontend/` — Vite 8.4 + React 19.3 + TypeScript 7.0 + Tailwind CSS v4 + `shadcn/ui` (`base-nova`) + Redux Toolkit (RTK Query) + React Hook Form + Zod.

---

## 2. Standard Commands (Run From `claims-workbench/`)

- **All-in-One**: `npm run dev` (starts backend + frontend concurrently across Windows/macOS/Linux)
- **Database**: `npm run db:up` | `npm run db:down` | `npm run db:reset` | `npm run db:logs`
- **Backend**: `npm run backend:dev` | `npm run backend:test` | `npm run backend:build`
- **Frontend**: `npm run frontend:dev` | `npm run frontend:test` | `npm run frontend:build` | `npm run frontend:lint`
- **Full Stack**: `npm test` | `npm run build` | `npm run docs:bundle`

> **Note**: `scripts/run-mvnw.mjs` automatically selects `mvnw.cmd` (Windows, auto-discovering OpenJDK 25 if `JAVA_HOME` is stale) or `./mvnw` (macOS/Linux).

---

## 3. Backend Engineering Rules (`backend/`)

- **Java 25 + Spring Boot 4.2.0**:
  - Do **not** add Lombok. Use Java `record`s for DTOs (`api/dto/*`) and explicit constructors/getters/setters on JPA entities.
  - Declare Spring Boot 4 modular starters explicitly (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-flyway`, `flyway-database-postgresql`, `springdoc-openapi-starter-webmvc-ui` `3.3.0`).
  - Use `FileSystemResource` (not deprecated `PathResource`) and SQL-standard `TIMESTAMP WITH TIME ZONE` in Flyway migrations so SQL runs identically on PostgreSQL 19 and H2 tests.
  - Never use removed Flyway properties (such as `spring.flyway.clean-on-validation-error`).
- **Contract & Error Handling**:
  - Keep REST controllers, DTOs, and enums strictly aligned with `docs/contracts/openapi.yaml`.
  - Return **RFC 7807 `ProblemDetail`** from `GlobalExceptionHandler` (`400`, `404`, `409`, `422` via `HttpStatus.UNPROCESSABLE_CONTENT`).
  - All `PATCH` endpoints must require `version` and enforce `@Version` optimistic locking; return `409 Conflict` including `currentVersion` and `currentStatus`.
- **Transactions, Audit & Async**:
  - Every claim mutation (`ClaimService`, `DocumentService`, `RepairerMessageService`) must execute in `@Transactional` and append an immutable `ClaimEvent`.
  - Keep `@Async` workers (`DocumentScanWorker`, `RepairerDispatchWorker`) in separate Spring beans and trigger them via `TransactionSynchronizationManager.afterCommit()` so async threads never bypass AOP proxies or read uncommitted rows.
  - Use `@EntityGraph(attributePaths = {"policy", "claimant", "assignedRepairer"})` on `ClaimRepository` queries when `spring.jpa.open-in-view: false`.
- **Security & RBAC**:
  - Uses `spring-boot-starter-security` + `spring-boot-starter-oauth2-resource-server` (`NimbusJwtEncoder` / `NimbusJwtDecoder` HS256) with BCrypt `PasswordEncoder` (`AppUser` table in `V2__security_users.sql`).
  - Demo data lives in `db/seed/demo_seed.sql` (not auto-run Flyway) and is loaded once via `POST /api/v1/bootstrap/seed-demo` (`409` if already initialized).
  - Enforce `currentUserService.ensureClaimAccess(claim)` on all claim/document/repairer mutations and reads so `ADJUSTER` accounts only access their own claims (`403 Forbidden` otherwise), while `ADMIN` has full access and `/api/v1/admin/**`.

---

## 4. Frontend Engineering Rules (`frontend/`)

- **Stack**: Vite `8.4.x` + React `19.3.x` + TypeScript `7.0.x` + Tailwind CSS v4 + `shadcn/ui` (`base-nova`) + Redux Toolkit (RTK Query `2.16.x`) + React Hook Form (`7.93.x`) + Zod (`4.6.x`) + `oxlint`.
- **TypeScript 7 & `shadcn/ui` Conventions**:
  - Respect `erasableSyntaxOnly: true` and `verbatimModuleSyntax: true` (use `type` unions instead of `enum`, and `import type` for type-only imports; do not add deprecated `baseUrl` in `tsconfig*.json`).
  - Compose `src/components/ui/*` primitives (`Button`, `Card`, `Badge`, `Tabs`, `Select`, `Input`, `ToggleGroup`, `Dialog`, `AlertDialog`, `Alert`, `Progress`, `Skeleton`, `Empty`, `Spinner`, `Field`, `Tooltip`, `Sonner`) rather than building raw HTML/div substitutes.
  - `style` is `base-nova` (Base UI): use `render={...}` rather than `asChild` when passing custom trigger elements.
  - Use semantic design tokens (`bg-background`, `text-muted-foreground`, `bg-primary`, `border-border`, `text-destructive`), `flex`/`grid` with `gap-*` (never `space-x-*`/`space-y-*`), `size-*` for equal dimensions, `cn()` from `@/lib/utils`, and `FieldGroup` + `Field` for forms.
  - Always include `DialogTitle`/`AlertDialogTitle` (use `sr-only` if hidden) and `TabsTrigger` inside `TabsList`.
- **Resilience & State**:
  - Use **RTK Query** (`claimsApi.ts` + tag invalidation) for server state and caching, paired with `authSlice.ts` (JWT `sessionStorage` persistence + `adminBackup` impersonation restore) and `workbenchSlice.ts` for UI filters/selection. Clear `selectedClaimId`, reset filters, and call `claimsApi.util.resetApiState()` on logout, impersonation (`AdminAdjustersPanel.tsx`), and return-to-admin (`App.tsx`) to prevent cross-role cache leaks or spurious `403` detail fetches. Note: `claimsApi.ts` resolves `http://localhost:5173/api/v1` when `import.meta.env.MODE === 'test'` so Node `undici` `Request` inside Vitest parses URLs cleanly, and attaches `Authorization: Bearer` headers via `prepareHeaders`.
  - Protected binary downloads (`DocumentsTab.tsx`) fetch with the Bearer token into a `Blob` object URL rather than plain `<a href>` navigation.
  - Use **React Hook Form + Zod** (`@hookform/resolvers/zod`, schemas in `src/schemas/claimSchemas.ts`) for all form validation; prefer `z.number()` + `{ valueAsNumber: true }` over `z.coerce.number()` to avoid `unknown` input-type drift under TypeScript 7.
  - Surface `409 Conflict` stale-version errors explicitly with a recovery action to refresh the latest claim.
  - Poll gently (`window.setInterval` inside `useEffect` calling `refetch()`, avoiding `setState` in effects flagged by React Compiler) while any claim document is `SCANNING` or any repairer message is `QUEUED` or `DISPATCHED`.

---

## 5. Git Branching & Hygiene

- Active phase development commits land on **`development`**; keep `main` clean for milestone merges/releases.
- Make one logical, descriptive commit per phase after all phase checks pass.
- Never commit `.env`, credentials, `node_modules/`, `backend/target/`, `frontend/dist/`, or uploaded files in `backend/data/uploads/`.

---

## 6. Phase-Gate Documentation Sync Protocol (When, What & How)

Every phase is **incomplete** until documentation matches the exact state of the codebase. Perform this sync **before** creating the phase commit.

### When to Update
- **At the end of every phase**, right after automated tests/builds pass and before `git commit`.
- **Immediately mid-phase** whenever a schema, API contract, library version, architecture pattern, or user-directed requirement changes.

### What to Update (Phase Checklist)
1. **`README.md`**:
   - Update **Project Status** (completed phases vs. next phase).
   - Update **Technology Stack** versions, **Repository Structure**, and **Running Locally** instructions/endpoints (`http://localhost:8080/swagger-ui.html`, `http://localhost:5173`, healthchecks) so any evaluator can run the current state immediately.
2. **`AGENTS.md`**:
   - Add any newly discovered toolchain quirks, lint/compiler constraints, or component patterns so future phases do not repeat mistakes.
3. **`docs/contracts/openapi.yaml`**:
   - Keep paths, query params, HTTP status codes, and DTO schemas 1:1 with backend controllers and frontend RTK Query endpoints.
4. **`docs/ARCHITECTURE.md` & `docs/adr/*`**:
   - Update `ARCHITECTURE.md` if domain entities, state transitions, sync/async flows, or frontend state/API boundaries changed.
   - Update existing ADRs (or add a new `ADR-00N`) when a key technology or architectural trade-off changes.
5. **`docs/ROADMAP.md`**:
   - Check off completed P0/P1 items and record any newly discovered follow-up gaps or deferred items.
6. **`docs/AI_WORKING_JOURNAL.md`**:
   - Append an entry for the phase using the mandatory 3-part format:
     - **What AI Proposed**
     - **Developer Direction, Challenge & Override**
     - **Outcome** (with verified commands, test counts, and commit/artifact status).

### How to Update
- **Verify, never guess**: Only write package versions, file paths, symbol names, command flags, and test/build counts directly observed in tool output during that phase.
- **Keep links clickable & accurate**: Verify relative links between `README.md`, `AGENTS.md`, and `docs/*` point to existing files.
- **Review `git diff` on docs** alongside code before committing the phase, and run `npm run docs:bundle` after doc edits so `docs/index.html` stays synced offline.
