# ADR-003: Vite + React + TypeScript + TanStack Query Workbench

- **Status**: Accepted
- **Date**: 2026-12-16

## Context

Claims adjusters spend hours daily in a single operational console triaging queues, inspecting policy limits, advancing statuses, uploading evidence, and messaging repairers. The UI prioritizes responsiveness, data density, keyboard efficiency, and explicit handling of stale server data over public-web SEO or marketing pages.

## Decision

Build the frontend as a **Vite + React 19 + TypeScript + Tailwind CSS** Single Page Application using **TanStack Query** for server-state management and **Vitest + React Testing Library** for component testing, managed via the root `package.json` npm workspace.

## Alternatives Considered

- **Next.js (App Router / SSR)**: Rejected because an internal authenticated claims workbench gains no value from SSR/SEO while adding server/client boundary complexity and slower local iteration compared to Vite.
- **Plain `useEffect` + `fetch` state**: Rejected because TanStack Query gives declarative caching, automatic background revalidation while async document scans / repairer dispatches settle, and clean mutation error/conflict handling.

## Consequences

- Sub-second HMR during development and a lightweight static bundle served behind a single `/api` proxy.
- TypeScript interfaces in `frontend/src/types/claims.ts` stay strictly aligned with `docs/contracts/openapi.yaml`.
