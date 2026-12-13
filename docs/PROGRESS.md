# Progress
Update at the end of every task. Status: todo | in-progress | done

| # | Task | FRs | Status |
|---|------|-----|--------|
| T1 | Foundation: Next.js, Prisma schema, lib helpers, UI shell | - | done |
| T2 | Auth and roles | FR01, FR02 | done |
| T3 | Create lot with manual label | FR03, FR04, FR09 | done |
| T4 | Marketplace search and filters | FR10, FR11 | done |
| T5 | Orders and handover | FR12, FR13, FR14 | done |
| T6 | Lot history and timeline | FR17, FR18, FR19 | done |
| T7 | Officer dashboard and admin | FR20 | done |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T7 complete. The officer area is fully implemented.

**New API routes** (all require OFFICER role; USER → 403, no cookie → 401):

- `GET /api/admin/stats` — expanded stats: user/lot/order counts, plus
  `kgByMaterial`, `lotsByMaterial`, `lotsByStatus`, `ordersByStatus`, and
  `lotsPerDay` (14 days, zero-filled). Replaces the old `GET /api/officer/stats`
  which still works for backward compatibility.
- `GET /api/admin/users?q=&page=&limit=` — paginated user list with lot count.
  Search matches name or email (case-insensitive).
- `PATCH /api/admin/users/[id]` — set `{ isActive: boolean }`. Officers cannot
  deactivate themselves (403) or other officers (403). Missing user → 404.
- `GET /api/admin/lots?material=&status=&q=&page=&limit=` — all lots across all
  statuses with optional filters. Officer sees sellerName (never email).
- `PATCH /api/admin/lots/[id]/remove` — sets status to REMOVED and logs
  `LOT_REMOVED` with the officer as actor. Rejects SOLD lots (409) and
  already-removed lots (409). Missing lot → 404.

**Frontend:**

- `OfficerSidebar` (`src/components/layout/officer-sidebar.tsx`) — client
  component with active-page highlighting via `usePathname`. Used by the officer
  layout which now wraps children in a flex container with the sidebar on the
  left.
- `/officer/dashboard` — `DashboardView` loads `/api/admin/stats`, shows 3 stat
  cards (users, lots, orders) and 3 recharts charts: bar chart of kg by material,
  doughnut of lots by status, line of lots created per day.
- `/officer/users` — `AdminUsersView` with debounced search (300 ms), paginated
  table, Activate/Deactivate buttons with toast feedback.
- `/officer/lots` — `AdminLotsView` with material/status selects and location
  search, paginated table, Timeline link, two-step remove (button → confirm /
  cancel) with toast feedback.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build` all clean. `npm run
smoke` runs 149 checks including a full admin section: 5× 401 (no cookie), 5×
403 (USER), stats shape, users pagination and search, deactivate/reactivate,
officer-cannot-deactivate-self 403, missing user 404, invalid id 400, lots
pagination and filters, officer remove (success + timeline event), remove-again
409, remove-sold 409, missing lot 404, invalid id 400.

Gotchas:
- `GET /api/officer/stats` (the original route) still exists and returns the
  old 6-field shape for any code that calls it; `/api/admin/stats` returns the
  full shape with charts data.
- Officer accounts (`role = OFFICER`) cannot be deactivated through the admin
  user endpoint; only USER accounts can be toggled.
- Recharts 3 (3.11.3) is installed. Pie label uses `PieLabelRenderProps` from
  recharts for type-safety since the callback receives generic props, not the
  strongly-typed data entry.
- Charts are wrapped in `"use client"` in a separate `admin-charts.tsx` file so
  the dashboard page itself can be a plain server component wrapping the client
  view component.
- The linter rule `react-hooks/set-state-in-effect` forbids calling any
  `setState` synchronously in the effect body; loading state is tracked by
  `result === null` rather than a separate boolean, following the existing
  codebase pattern.

## Next

T8 — Hardening, smoke test polish, README: check .env.example is current, add
startup instructions to README.md, verify all smoke checks still pass, do a
final `npm run build` clean, tag the submission commit.

## Known issues
- Seed lots have no photos (placeholder UI) and no `LotEvent` rows; their
  timeline shows the empty state by design.
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` is required in production.
- The old `/api/officer/stats` route remains for compatibility but returns the
  old short shape; callers should migrate to `/api/admin/stats`.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
- `recharts` 3.11.3 — charts on the officer dashboard (bar, doughnut, line)

## Known issues
- The officer dashboard/users/lots pages are still placeholders until T7.
- Seed lots have no photos (so the placeholder path is exercised) and no
  `LotEvent` rows; their timeline shows the empty state by design.
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` is required in production.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
