# ADR-005: Spring Security 7 Stateless JWT RBAC & Empty-First Demo Bootstrap

- **Status**: Accepted
- **Date**: 2026-12-16

## Context

The workbench requires role-based access control separating `ADMIN` (full cross-market visibility, adjuster management, claim reassignment) from `ADJUSTER` (`Sarah Chen`, `Marcus Vance`, scoped strictly to their assigned caseload), plus a polished empty-first landing flow that seeds demo data and credentials on demand.

## Decision

1. **Stateless HS256 JWT Authentication**: Use `spring-boot-starter-security` + `spring-boot-starter-oauth2-resource-server` (`NimbusJwtEncoder` / `NimbusJwtDecoder`) rather than cookie-based sessions or `jjwt-jackson`, avoiding CSRF complexity across Vite's `/api` proxy and avoiding Jackson 2/3 conflicts on Spring Boot 4.2.0.
2. **BCrypt + One-Time Credential Issuance + Scoped Admin Impersonation**:
   - Store only BCrypt hashes in `app_users`.
   - `POST /api/v1/bootstrap/seed-demo` runs `db/seed/demo_seed.sql` once on an empty database (`409 Conflict` if already seeded) and returns the one-time **Admin** credentials.
   - Inside the Admin console, Admins can **Login as Adjuster** (`POST /api/v1/admin/impersonate/{id}`, issuing a JWT carrying `impersonatedBy`) or **Reset/Create Adjuster** to generate one-time copyable credentials for reviewers.
3. **Row-Level RBAC**: Enforce `CurrentUserService.ensureClaimAccess(claim)` across `ClaimService`, `DocumentService`, and `RepairerMessageService`, returning `403 Forbidden` RFC 7807 `ProblemDetail` when an `ADJUSTER` accesses another adjuster's claim.

## Consequences

- Fresh deployments start completely empty with zero pre-loaded credentials in Git or SQL migrations.
- Evaluators can test both real manual BCrypt login and one-click Admin-to-Adjuster role switching with full auditability.
