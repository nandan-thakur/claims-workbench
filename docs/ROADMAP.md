# Roadmap, Prioritization & Known Gaps

## Sprint Prioritization & Phase Status

Within a 2–3 hour sprint window, work is sequenced strictly around the highest-value adjuster workflow bottlenecks:

1. **P0 — Core Adjuster Loop & Contract Integrity**
   - [x] Explicit OpenAPI 3.0.3 contract (`docs/contracts/openapi.yaml`) decoupling frontend & backend teams. *(Phase 1)*
   - [x] Relational schema + Flyway 12 migrations (`V1` + `V2`) across 6 markets (`UK`, `US`, `DE`, `SG`, `AU`, `JP`) on PostgreSQL 19. *(Phase 2)*
   - [x] Backend domain logic, state machine, `@Version` optimistic locking (`409 Conflict`), exposure calculator, async document scan & repairer outbox workers, and `13/13` unit/MockMvc tests. *(Phase 3)*
   - [x] Vite 8 + React 19 + `shadcn/ui` + Redux Toolkit (RTK Query) + React Hook Form + Zod frontend foundation & unit tests. *(Phase 4)*
   - [x] Interactive Adjuster Workbench UI components (`CaseloadQueue`, `ClaimDetailPane`, `ExposureMeterCard`, `DocumentsTab`, `RepairerCommsTab`, `NewClaimModal`) & Vitest component tests (`7/7`). *(Phase 5)*
   - [x] Full-stack E2E browser verification across all workflows & hardening fixes (open-claims-first sorting, FNOL auto-selection, readable Base UI labels, `nativeButton={false}`). *(Phase 6)*
   - [x] Cross-platform scripts (`scripts/run-mvnw.mjs`, `scripts/dev-all.mjs`), empty-first seed SQL (`demo_seed.sql`), and Spring Security 7 stateless JWT RBAC (`ADMIN` & `ADJUSTER`). *(Phase 7)*
   - [x] Frontend empty-first bootstrap screen, Login & Profile dialogs, Admin Adjusters panel, FilterBar adjuster filtering & scoped Adjuster panel (`13/13` Vitest tests). *(Phase 8 + post-phase fixes)*
   - [x] Live RBAC E2E browser verification against PostgreSQL 19 (empty bootstrap, Admin global scope, impersonation, manual adjuster login, `0` console/`>= 400` errors) + 6 screenshots in `docs/screenshots/`. *(Phase 9)*
   - [x] Local browser documentation portal (`docs/index.html` + `docs/docs-bundle.js`), `docs/WALKTHROUGH_NOTES.md`, final build/test verification & merge to `main`. *(Phase 10)*

2. **P1 — Hardening & Operational Polish (If Given 1–2 More Days)**
   - **External Enterprise IdP (OIDC/Entra ID) & Dual-Control Supervisor Approval**: Upgrade local BCrypt/JWT issuer to enterprise OIDC federation and require supervisor sign-off when `overLimitWarning = true`.
   - **Real-Time Push Updates**: Add Server-Sent Events (SSE) or WebSockets for live updates when async document scans finish, repairer replies arrive, or another adjuster modifies a claim instead of RTK Query `pollingInterval`.
   - **Object Storage (S3 / Azure Blob)**: Replace `LocalFileStorageService` behind a `DocumentStoragePort` interface with pre-signed URLs and server-side encryption.
   - **Real Outbox Poller + Dead-Letter Queue**: Back `RepairerMessage` dispatch with a scheduled PostgreSQL `FOR UPDATE SKIP LOCKED` worker or Kafka/RabbitMQ broker for multi-instance horizontal scaling.

3. **P2 — Enterprise Scale & Analytics (Next Quarter)**
   - **FX Rate Service & Historical Snapshotting**: Snapshot the FX rate on `ClaimEvent` at settlement time rather than reading current market FX rates dynamically.
   - **Bulk Actions & Assignment Balancing**: Auto-assign incoming FNOL claims by market, line of business, and adjuster workload capacity.
   - **Automated E2E Browser Suite**: Playwright tests running against the full Docker Compose + Spring Boot + Vite stack in CI.

---

## Known Gaps (Intentional Sprint Trade-offs)

- **Local JWT RBAC Auth Context**: Authentication uses local BCrypt accounts + HS256 JWTs (`ADMIN` / `ADJUSTER`) seeded on demand via `/api/v1/bootstrap/seed-demo` rather than an external OIDC provider, preserving frictionless local evaluation.
- **In-Process `@Async` Worker**: Async document scanning (`DocumentScanWorker`) and repairer dispatch (`RepairerDispatchWorker`) run via Spring `@Async` rather than a dedicated external message broker; durable state lives in PostgreSQL (`scan_status`, `dispatch_status`), making broker migration straightforward.
- **Local Disk Document Storage**: Uploaded files are persisted under `backend/data/uploads/` instead of cloud blob storage.
- **Static FX Rates**: Seeded in the `markets` table (`fx_rate_to_usd`) rather than pulled from a live treasury feed.
