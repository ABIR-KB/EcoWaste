# Progress
Update at the end of every task. Status: todo | in-progress | done

| # | Task | FRs | Status |
|---|------|-----|--------|
| T1 | Foundation: Next.js, Prisma schema, lib helpers, UI shell | - | done |
| T2 | Auth and roles | FR01, FR02 | done |
| T3 | Create lot with manual label | FR03, FR04, FR09 | todo |
| T4 | Marketplace search and filters | FR10, FR11 | todo |
| T5 | Orders and handover | FR12, FR13, FR14 | todo |
| T6 | Lot history and timeline | FR17, FR18, FR19 | todo |
| T7 | Officer dashboard and admin | FR20 | todo |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T2 complete. Auth is end-to-end: register (`USER` only), login with a 1-day
httpOnly JWT cookie, logout, `GET/PATCH /api/me` (name and password with current
password check), inactive accounts rejected, and role guards. Pages `/login`,
`/register`, `/profile`, a working landing page, and a role-aware Navbar.
`(user)` layouts redirect signed-out visitors to `/login`; `officer` layouts
redirect non-officers to `/marketplace`. Login sends USER to `/marketplace` and
OFFICER to `/officer/dashboard`. Seed accounts are idempotent:
`officer@ecowaste.test / Officer123!`, `user1@ecowaste.test` and
`user2@ecowaste.test` / `User1234!`. `GET /api/officer/stats` is the first
`requireRole(OFFICER)` route and backs T7. Marketplace/orders/officer pages are
placeholders for T3–T7.

Verify: `npx tsc --noEmit`, `npm run lint`, and `npm run build` are clean. With
the server running, `npm run smoke` covers health, register (including an
injected `role: "OFFICER"` that must stay USER), duplicate email, login cookie
flags/expiry, `/api/me` with and without cookie, name/password updates, logout,
password re-login, and 403 for USER on `/api/officer/stats`. In the browser:
signed-out `/marketplace` → `/login`; USER `/officer/dashboard` →
`/marketplace`; signed-in `/login` → home area.

Gotchas:
- Prisma is pinned to 6.x. Prisma 7 requires ESM, a custom generated-client
  output, and `@prisma/adapter-pg`; the project rules import enums from
  `@prisma/client`, so stay on 6.x unless those rules change.
- In this workspace `.env` points at a local PostgreSQL cluster on port 55432
  (the system server on 5432 is not usable by this user). README setup uses
  Docker on 5432 for a normal machine.
- Login/logout use `window.location.replace` so the server-rendered Navbar
  refreshes; plain client navigation would leave stale role links.
- Session cookies use `secure: true` in production, so test production builds
  over HTTPS or localhost.

## Next

T3 — create lot with manual label (FR03, FR04, FR09): lot schema/service,
`POST /api/lots`, photo upload, `(user)/lots/new` form, `my-lots` list.

## Known issues
- Marketplace, lot detail, orders, and officer dashboard/users/lots pages are
  placeholders until T3–T7.
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` is required in production.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
