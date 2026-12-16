# Technology Stack & Library Inventory

Complete breakdown of all backend and frontend libraries used in `claims-workbench/`, separated by whether they were **included at project scaffolding** (`start.spring.io` / `create-vite`) or **added during development**, along with the rationale for each dependency.

> **Placement Decision**: Placed directly in `docs/` alongside `ARCHITECTURE.md`, `ROADMAP.md`, and `AI_WORKING_JOURNAL.md` rather than in a separate subfolder or at the repository root, keeping `docs/` as the single documentation hub per `AGENTS.md`.

---

## 1. Backend Libraries (`backend/pom.xml`)

Managed by `org.springframework.boot:spring-boot-starter-parent` (`4.2.0`) targeting **Java 25**.

### A. Included at Project Creation (`start.spring.io` Spring Initializr)

| Library / Starter | Scope | Why It Is Used |
| :--- | :--- | :--- |
| `org.springframework.boot:spring-boot-starter-webmvc` | Compile | Spring Boot 4 modular starter for Spring MVC, embedded Tomcat 11, Jackson JSON serialization, and `@RestController` endpoints |
| `org.springframework.boot:spring-boot-starter-data-jpa` | Compile | JPA / Hibernate ORM (`7.4.15.Final`) for domain entities, `@Version` optimistic locking, `@EntityGraph` hydration, and `JpaSpecificationExecutor` queue filtering |
| `org.springframework.boot:spring-boot-starter-validation` | Compile | Jakarta Bean Validation (`@Valid`, `@NotBlank`, `@NotNull`, `@DecimalMin`, `@Email`) on API request records |
| `org.springframework.boot:spring-boot-starter-flyway` | Compile | Spring Boot 4 modular starter enabling Flyway (`12.11.0`) versioned SQL migrations (`V1__init_schema.sql`, `V2__seed_data.sql`) |
| `org.flywaydb:flyway-database-postgresql` | Compile | PostgreSQL dialect module required by Flyway 11/12 when migrating PostgreSQL 19 |
| `org.springframework.boot:spring-boot-starter-actuator` | Compile | Operational `/actuator/health` (`liveness` / `readiness`) and `/actuator/info` endpoints |
| `org.postgresql:postgresql` (`42.7.14` via BOM) | Runtime | Official PostgreSQL JDBC driver connecting the service to Dockerized PostgreSQL 19 |
| `org.springframework.boot:spring-boot-starter-webmvc-test` | Test | Spring Boot 4 WebMVC test slice & `MockMvc` support for API integration tests |
| `org.springframework.boot:spring-boot-starter-data-jpa-test` | Test | JPA/Hibernate test slice support |
| `org.springframework.boot:spring-boot-starter-flyway-test` | Test | Flyway test auto-configuration for isolated test runs |
| `org.springframework.boot:spring-boot-starter-validation-test` | Test | Bean Validation support in test contexts |
| `org.springframework.boot:spring-boot-starter-actuator-test` | Test | Actuator test support in `@SpringBootTest` |

### B. Added During Development

| Library / Dependency | Scope | Why It Is Used |
| :--- | :--- | :--- |
| `org.springdoc:springdoc-openapi-starter-webmvc-ui` (`3.3.0`) | Compile | Spring Boot 4–compatible OpenAPI 3 generator serving `/v3/api-docs` and interactive `/swagger-ui.html` UI |
| `org.springframework.boot:spring-boot-starter-security` | Compile | Spring Security 7 filter chain, `@EnableMethodSecurity`, and BCrypt `PasswordEncoder` |
| `org.springframework.boot:spring-boot-starter-oauth2-resource-server` | Compile | Provides `NimbusJwtEncoder` / `NimbusJwtDecoder` for stateless HS256 JWT issuance & validation without Jackson 2/3 conflict |
| `org.springframework.boot:spring-boot-starter-security-test` | Test | `SecurityMockMvcConfigurers.springSecurity()` integration testing support |
| `com.h2database:h2` (`2.5.252` via BOM) | Test | In-memory SQL engine (`MODE=PostgreSQL`) enabling fast, isolated `mvnw.cmd test` execution without requiring a live Docker daemon |

### C. Intentionally Omitted
- **Lombok**: Excluded deliberately to eliminate annotation-processor bytecode lag on OpenJDK 25; native Java 25 `record`s handle DTO immutability cleanly.

---

## 2. Frontend Libraries (`frontend/package.json`)

### A. Included at Project Creation (`npx create-vite@latest frontend --template react-ts`)

| Package | Version | Why It Is Used |
| :--- | :--- | :--- |
| `react` & `react-dom` | `^19.3.1` | Core UI component runtime and DOM renderer |
| `vite` | `^8.4.3` | Dev server (with `/api` & `/actuator` proxy), HMR, and production bundler |
| `@vitejs/plugin-react` | `^6.3.1` | Official Vite React Fast Refresh and JSX transform plugin |
| `typescript` | `~7.0.2` | Strict static type checking aligned with `docs/contracts/openapi.yaml` |
| `@types/react`, `@types/react-dom`, `@types/node` | `^19.3.3` / `^19.3.0` / `^26.6.12` | TypeScript declarations for React 19 and Node path APIs in `vite.config.ts` |
| `oxlint` | `^1.97.0` | Fast Rust-based linter (`npm run frontend:lint`) enforcing React and React Compiler rules |

### B. Added Explicitly During Development (State, Forms, Styling & Testing)

| Package | Version | Why It Is Used |
| :--- | :--- | :--- |
| `@reduxjs/toolkit` | `^2.16.0` | Unified Redux store (`workbenchSlice`) + **RTK Query** (`claimsApi`) for declarative API caching, tag invalidation, and `409 Conflict` error parsing |
| `react-redux` | `^9.3.1` | React bindings (`Provider`, typed `useAppDispatch` / `useAppSelector`) |
| `react-hook-form` | `^7.93.0` | Performant form state management for FNOL creation, exposure edits, status reasons, and repairer messaging |
| `zod` | `^4.6.7` | Schema-first client validation (`src/schemas/claimSchemas.ts`) mirroring backend validation rules |
| `@hookform/resolvers` | `^7.0.20` | Integrates Zod schemas (`zodResolver`) with React Hook Form |
| `tailwindcss` & `@tailwindcss/vite` | `^4.3.5` | Tailwind CSS v4 engine integrated into Vite and `shadcn/ui` `@theme inline` tokens |
| `lucide-react` | `^1.92.0` | Consistent icon set for queue badges, KPI cards, tabs, and action controls |
| `sonner` | `^2.0.8` | Non-blocking toast notifications for claim transitions, exposure updates, uploads, and retries |
| `vitest` | `^5.1.2` | Vite-native test runner for Redux, Zod, and component tests |
| `@testing-library/react` & `@testing-library/jest-dom` | `^16.3.3` / `^8.0.0` | DOM rendering, user-event firing, and assertion matchers |
| `jsdom` | `^31.3.0` | Browser DOM simulation environment for Vitest component tests |

### C. Added via `npx shadcn@latest init` & `npx shadcn@latest add`

| Package | Version | Why It Is Used |
| :--- | :--- | :--- |
| `shadcn` | `^4.24.1` | CLI and `shadcn/tailwind.css` theme system powering `src/components/ui/*` (`base-nova` style) |
| `@base-ui/react` | `^1.9.0` | Accessible unstyled primitives (Dialog, AlertDialog, Select, Tabs, ToggleGroup, ScrollArea, Progress, Tooltip, Field) |
| `class-variance-authority` | `^0.7.1` | Variant styling (`cva`) used across `Button`, `Badge`, `Alert`, `Tabs`, and `Toggle` |
| `cn` | `^0.5.2` | Classname merge helper re-exported by `src/lib/utils.ts` |
| `tw-animate-css` | `^1.5.0` | Animation utilities imported in `src/index.css` for overlays and dialogs |
| `@fontsource-variable/geist` | `^5.3.1` | Self-hosted Geist Variable font ensuring consistent offline typography |
| `next-themes` | `^0.4.6` | Installed automatically by `shadcn`'s `sonner` template (unused at runtime; `src/components/ui/sonner.tsx` defaults directly to `theme="light"`) |
