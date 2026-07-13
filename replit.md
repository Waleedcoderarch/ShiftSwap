# ShiftSwap

A full-stack shift swap and scheduling web app for hourly workers — restaurants, retail, and small teams. Workers can view their schedule, request shift swaps, claim open shifts, and get notified of changes. Managers can build schedules, approve swaps, and manage team members.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter (routing), TanStack Query
- API: Express 5
- Auth: Replit Auth (OIDC via `openid-client`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — DB schema (auth.ts, workplaces.ts, shifts.ts, swapRequests.ts, notifications.ts)
- `lib/api-zod/src/generated/` — Zod validation schemas (generated)
- `lib/api-client-react/src/generated/` — React Query hooks (generated)
- `lib/replit-auth-web/` — shared `useAuth` hook for the frontend
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/shiftswap/src/pages/` — React page components

## Architecture decisions

- Contract-first: OpenAPI spec drives both Zod validation (server) and React Query hooks (client)
- Replit Auth OIDC — sessions stored in PostgreSQL `sessions` table (not JWT)
- Roles: `manager` and `worker` per workplace — stored in `workplace_members.role`
- Open shifts: created either by managers (no userId) or by swap requests (userId set, status → "open")
- Claiming open shifts requires finding the associated swap request and calling the claim endpoint

## Product

- **Workers** see their upcoming shifts, request swaps/giveaways, claim open shifts
- **Managers** see the full team schedule, create shifts, approve/deny swap requests, manage members
- **Workplaces** are joined via 6-character invite codes; a user can belong to multiple workplaces
- **Notifications** are created server-side on swap events (claimed, approved, denied)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml` before touching frontend or validation code
- Run `pnpm run typecheck:libs` after any change to `lib/*` packages before checking leaf artifacts
- The `@import` in `index.css` for Google Fonts must come before `@tailwind` directives
- API server needs a restart (workflow) after route changes to recompile with esbuild

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `replit-auth` skill for auth flow and session management details
