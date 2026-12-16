# Roadmap, Prioritization & Known Gaps

## Sprint Prioritization Logic

Within a 2–3 hour sprint window, work is sequenced strictly around the highest-value adjuster workflow bottlenecks:

1. **P0 — Core Adjuster Loop & Contract Integrity (In Scope)**
   - Explicit OpenAPI 3.0.3 contract (`docs/contracts/openapi.yaml`) decoupling frontend & backend teams.
   - Relational schema + Flyway migrations across 6 markets (`UK`, `US`, `DE`, `SG`, `AU`, `JP`).
   - Caseload triage queue with server-side filtering, SLA urgency, and USD-normalized exposure rollups.
   - Validated claim state machine + `@Version` optimistic locking (`409 Conflict`) + immutable `ClaimEvent` audit log.
   - Liability exposure management with policy coverage limit warnings.
   - Document upload/download with async scan lifecycle and transactional partner repairer outbox with retry.

2. **P1 — Hardening & Operational Polish (If Given 1–2 More Days)**
   - **Authentication & RBAC**: Integrate OIDC/JWT (e.g., Keycloak / Entra ID) so `assignedAdjuster` comes from verified identity claims and high-value reserve overrides (`overLimitWarning = true`) require supervisor approval role.
   - **Real-Time Push Updates**: Add Server-Sent Events (SSE) or WebSockets for live updates when async document scans finish, repairer replies arrive, or another adjuster modifies a claim instead of short-interval polling.
   - **Object Storage (S3 / Azure Blob)**: Replace `LocalFileStorageService` behind a `DocumentStoragePort` interface with pre-signed URLs and server-side encryption.
   - **Real Outbox Poller + Dead-Letter Queue**: Back `RepairerMessage` dispatch with a scheduled PostgreSQL `FOR UPDATE SKIP LOCKED` worker or Kafka/RabbitMQ broker for multi-instance horizontal scaling.

3. **P2 — Enterprise Scale & Analytics (Next Quarter)**
   - **FX Rate Service & Historical Snapshotting**: Snapshot the FX rate on `ClaimEvent` at settlement time rather than reading current market FX rates dynamically.
   - **Bulk Actions & Assignment Balancing**: Auto-assign incoming FNOL claims by market, line of business, and adjuster workload capacity.
   - **Automated E2E Browser Suite**: Playwright tests running against the full Docker Compose + Spring Boot + Vite stack in CI.

---

## Known Gaps (Intentional Sprint Trade-offs)

- **Simulated Auth Context**: Adjuster identity is selectable via an in-app header switcher (`X-Adjuster-Name` / query context) rather than full OAuth2 login, keeping local evaluation frictionless.
- **In-Process `@Async` Worker**: Async document scanning and repairer dispatch run via Spring `@Async` rather than a dedicated external message broker; durable state lives in PostgreSQL (`scan_status`, `dispatch_status`), making broker migration straightforward.
- **Local Disk Document Storage**: Uploaded files are persisted under `backend/data/uploads/` instead of cloud blob storage.
- **Static FX Rates**: Seeded in the `markets` table (`fx_rate_to_usd`) rather than pulled from a live treasury feed.
