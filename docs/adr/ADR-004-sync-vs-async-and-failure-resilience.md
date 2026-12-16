# ADR-004: Sync vs. Async Boundaries & Failure Resilience

- **Status**: Accepted
- **Date**: 2026-12-16

## Context

The workbench integrates fast relational claim mutations with slower I/O and external partner repairer communications. We must define which operations block the adjuster and how the system behaves under concurrent edits, partial writes, and slow or failing downstream systems.

## Decision

1. **Synchronous Operations**:
   - Queue reads, workload KPI aggregation, and claim detail hydration (`GET`).
   - Claim status transitions, liability exposure updates, and repairer assignment (`PATCH`).
   - All `PATCH` endpoints enforce **optimistic locking via `@Version`**; stale versions fail fast with **HTTP `409 Conflict`** RFC 7807 `ProblemDetail` carrying `currentVersion` and `currentStatus`.
2. **Asynchronous Operations**:
   - **Document Upload (`202 Accepted`)**: File bytes and `ClaimDocument` (`SCANNING`) + `ClaimEvent` are persisted atomically; `DocumentScanWorker` (`@Async`, triggered via `TransactionSynchronizationManager.afterCommit()`) transitions to `VERIFIED` or `QUARANTINED`.
   - **Partner Repairer Messaging (`202 Accepted`)**: Uses a **Transactional Outbox** pattern—`RepairerMessage` (`QUEUED`) and `ClaimEvent` commit atomically before `RepairerDispatchWorker` (`@Async`, triggered via `afterCommit()`) dispatches (`DISPATCHED` → `DELIVERED` or `FAILED`). Failed messages expose `lastError`, `attemptCount`, and a manual `Retry` action.

## Alternatives Considered

- **Synchronous Partner Email/Webhook Calls**: Rejected because slow or down repairer gateways would stall the adjuster's UI and risk partial writes or rolled-back audit logs.
- **Pessimistic Row Locks Held Across User Think-Time**: Rejected because adjusters frequently leave claims open across calls/tabs; optimistic locking provides safety without deadlocks.

## Consequences

- Adjusters get instant feedback on local actions while retaining full visibility into background scan/delivery progress.
- Every claim state mutation is guaranteed to have a matching `ClaimEvent` inside the same PostgreSQL transaction.
