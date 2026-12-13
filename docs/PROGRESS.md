# Progress
Update at the end of every task. Status: todo | in-progress | done

| # | Task | FRs | Status |
|---|------|-----|--------|
| T1 | Foundation: Next.js, Prisma schema, lib helpers, UI shell | - | done |
| T2 | Auth and roles | FR01, FR02 | done |
| T3 | Create lot with manual label | FR03, FR04, FR09 | done |
| T4 | Marketplace search and filters | FR10, FR11 | todo |
| T5 | Orders and handover | FR12, FR13, FR14 | todo |
| T6 | Lot history and timeline | FR17, FR18, FR19 | todo |
| T7 | Officer dashboard and admin | FR20 | todo |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T3 complete. Sellers can create and manage lots end-to-end. `POST /api/classify`
accepts a multipart JPG/PNG/WebP up to 5 MB, saves it under `uploads/` with a
random name, calls the classifier stub and returns
`{ photoPath, aiLabel, aiConfidence, stub }` (label null, confidence 0).
`GET /api/uploads/[file]` serves those photos publicly with a strict filename
check and the right content type. `POST /api/lots` validates material,
positive quantity, unit (default `kg`), location and optional photo/suggestion,
then creates the lot and logs `LOT_CREATED` plus `LABEL_SET_MANUALLY`,
`LABEL_CONFIRMED` or `LABEL_CORRECTED` in one transaction. `GET
/api/lots/mine` returns all own lots newest first. `PATCH /api/lots/[id]` edits
quantity/location and `DELETE /api/lots/[id]` sets `REMOVED`; both are
owner-only, only while `AVAILABLE`, use a conditional update, and log
`LOT_UPDATED` / `LOT_REMOVED`. Lots are never hard-deleted. The UI has a
two-step `/lots/new` wizard (photo preview + upload, then suggestion/material,
quantity, unit, location) and a `/my-lots` table with status badges and inline
edit/remove actions.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build`, then `npm run
smoke` with the server running. Smoke now covers auth plus upload auth/type/size
limits, the stub response, photo serving and traversal rejection, lot creation
for all three label events, `mine`, owner-only edit/remove, non-available
conflicts, and removed lots remaining in history. The whole UI path was also
clicked through in headless Chrome: login → `/lots/new` → photo upload → publish
→ inline edit → remove.

Gotchas:
- Prisma is pinned to 6.x. Prisma 7 requires ESM, a custom generated-client
  output, and `@prisma/adapter-pg`; the project rules import enums from
  `@prisma/client`, so stay on 6.x unless those rules change.
- In this workspace `.env` points at a local PostgreSQL cluster on port 55432
  (the system server on 5432 is not usable by this user). README setup uses
  Docker on 5432 for a normal machine.
- Lot photos live on local disk in `uploads/` (git-ignored). Abandoned uploads
  are not cleaned up, and a multi-instance deployment would need object storage.
- Login/logout use `window.location.replace` so the server-rendered Navbar
  refreshes; plain client navigation would leave stale role links.
- `photoPath` is restricted to `/api/uploads/<random>.<ext>`; do not accept
  external image URLs.
- Smoke creates lots for a fresh throwaway user each run. Removed smoke lots
  remain in that user's history by design.

## Next

T4 — marketplace search and filters (FR10, FR11): `GET /api/lots` with
material/status/text filters and pagination, marketplace cards, lot detail.

## Known issues
- Marketplace, lot detail, orders, and officer dashboard/users/lots pages are
  still placeholders until T4–T7.
- The seed creates accounts only; demo lots will be added when the marketplace
  exists.
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` is required in production.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
