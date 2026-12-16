# ADR-003: Vite + React + TypeScript + `shadcn/ui` + RTK Query + RHF + Zod

- **Status**: Accepted
- **Date**: 2026-12-16

## Context

Claims adjusters spend hours daily in a single operational console triaging queues, inspecting policy limits, advancing statuses, uploading evidence, and messaging repairers. The UI prioritizes responsiveness, component consistency, minimal state boilerplate, strict client/server schema alignment, and explicit handling of stale server data.

## Decision

Build the frontend as a **Vite 8 + React 19 + TypeScript + Tailwind CSS v4** Single Page Application using:
1. **`shadcn/ui`** for accessible, composable UI primitives with semantic design tokens.
2. **Redux Toolkit + RTK Query (`@reduxjs/toolkit`)** for API caching, automatic tag invalidation, polling of async scan/dispatch states, and shared workbench UI state (selected claim, active adjuster, queue filters) in one cohesive store with minimal boilerplate.
3. **React Hook Form + Zod (`react-hook-form` + `@hookform/resolvers` + `zod`)** for declarative, schema-validated forms (FNOL intake, reserve/exposure updates, status transition notes, repairer messaging).
4. **Vitest + React Testing Library** for component and state testing.

## Alternatives Considered

- **Next.js (App Router / SSR)**: Rejected because an internal claims workbench gains no value from SSR/SEO while adding server/client boundary complexity compared to Vite.
- **TanStack Query + separate React Context / Zustand**: Rejected in favor of Redux Toolkit + RTK Query so both server cache (RTK Query endpoints + tag invalidation) and UI state (active adjuster, selected claim, filter state) live cleanly in one typed store with less custom wiring.
- **Uncontrolled manual form state**: Rejected because React Hook Form + Zod shares clean validation rules and avoids unnecessary re-renders on dense forms.

## Consequences

- Sub-second HMR during development behind a single `/api` Vite proxy.
- TypeScript types and Zod schemas in `frontend/` stay tightly aligned with `docs/contracts/openapi.yaml`.
