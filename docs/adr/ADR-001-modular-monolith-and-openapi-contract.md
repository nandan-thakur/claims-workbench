# ADR-001: Modular Monolith & Contract-First OpenAPI Boundary

- **Status**: Accepted
- **Date**: 2026-12-16

## Context

The assessment states that ProtectYou Insurance's backend is being built by a separate team while we define the scope, API contract, data model, and UI within a sprint timeframe. We must balance team-boundary clarity against sprint delivery speed and operational simplicity.

## Decision

1. Structure the backend as a **Modular Monolith** inside one Spring Boot deployable unit with strict domain packages (`market`, `policy`, `claimant`, `claim`, `document`, `repairer`) and a clean REST API facade (`api`).
2. Define the frontend/backend interface upfront using an **OpenAPI 3.0.3 contract** ([`docs/contracts/openapi.yaml`](../contracts/openapi.yaml)) paired with **RFC 7807 `ProblemDetail`** error responses.

## Alternatives Considered

- **Separate Microservices (Claims, Documents, Repairer Comms, Policy)**: Rejected for this stage due to distributed transaction complexity, extra local runtime overhead, and unnecessary cross-service latency for tight ACID invariants (e.g., updating claim status + recording `ClaimEvent` + queuing repairer outbox).
- **Code-First Ad-Hoc Endpoints**: Rejected because a separate backend team requires an explicit, stable contract covering error payloads (`409 Conflict`, `422 Unprocessable Entity`), enums, and pagination shapes.

## Consequences

- Frontend and backend teams can work in parallel against `docs/contracts/openapi.yaml`.
- ACID transactions span `Claim`, `ClaimEvent`, and outbox writes natively without distributed 2PC/Saga complexity.
- If `document` or `repairer` throughput later requires independent scaling, package isolation allows extracting them cleanly behind internal ports.
