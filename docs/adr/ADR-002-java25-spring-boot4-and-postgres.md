# ADR-002: Java 25, Spring Boot 4.2.0 & Dockerized PostgreSQL 19

- **Status**: Accepted
- **Date**: 2026-12-16

## Context

The assessment constrains the backend to C#/.NET or Java/Spring Boot and leaves the database choice open with justification. Locally, OpenJDK 25 and Docker are available while `.NET` is not installed.

## Decision

1. **Backend**: **Java 25 + Spring Boot 4.2.0** (Spring Framework 7 / Jakarta EE 11) with the **Maven Wrapper (`mvnw` / `mvnw.cmd`)**.
   - Avoid Lombok and instead use native **Java `record`s** for immutable DTOs and explicit JPA constructors/accessors.
2. **Database**: **PostgreSQL 19 Alpine** provisioned via `docker-compose.yml` (mounted at `/var/lib/postgresql`) with **Flyway 12** (`spring-boot-starter-flyway` + `flyway-database-postgresql`) managing versioned SQL migrations.
3. **Automated Test Isolation**: Use an H2 PostgreSQL-compatibility test profile (`TIMESTAMP WITH TIME ZONE` SQL-standard DDL) so unit/slice/MockMvc tests execute rapidly with zero external daemon friction.

## Alternatives Considered

- **Embedded H2 / SQLite as primary runtime DB**: Rejected for primary runtime because embedded databases can mask PostgreSQL locking, `NUMERIC(14,2)` precision, and timezone timestamp behaviors.
- **Lombok on Java 25**: Rejected because annotation-processor bytecode manipulation frequently lags newly released JDKs; Java 25 `record`s remove most boilerplate natively.

## Consequences

- Real PostgreSQL constraints, indexes, and transactional guarantees are exercised locally via `npm run db:up`.
- Maven Wrapper eliminates global Maven installation requirements for evaluators.
- Spring Boot 4 modular starters (`spring-boot-starter-webmvc`, `spring-boot-starter-flyway`, `springdoc-openapi-starter-webmvc-ui` 3.3.0) must be declared explicitly.
