# Progress
Update at the end of every task. Status: todo | in-progress | done

| # | Task | FRs | Status |
|---|------|-----|--------|
| T1 | Foundation: Next.js, Prisma schema, lib helpers, UI shell | - | done |
| T2 | Auth and roles | FR01, FR02 | done |
| T3 | Create lot with manual label | FR03, FR04, FR09 | done |
| T4 | Marketplace search and filters | FR10, FR11 | done |
| T5 | Orders and handover | FR12, FR13, FR14 | todo |
| T6 | Lot history and timeline | FR17, FR18, FR19 | todo |
| T7 | Officer dashboard and admin | FR20 | todo |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T4 complete. The marketplace is live end-to-end. `GET /api/lots` (auth) returns
one page of lots plus `{ total, page, pages }`: default status `AVAILABLE`,
optional `status`, exact `material`, case-insensitive `location`/`q` contains
filters over location, `sort` (`newest` | `quantity`), `page` (default 1) and
`limit` (default 12, max 50). Items expose the seller's name only; no email or
seller id. `GET /api/lots/[id]` returns full detail with seller name and 404s for
missing lots. `/api/lots/mine` still resolves alongside the dynamic route. The
`/marketplace` page has material/location/sort filters, a responsive card grid
(photo or placeholder, material/status badges, quantity, location, seller),
loading/error/empty states and client pagination. `/lots/[id]` shows the photo,
facts and clearly marked T5 order and T6 timeline placeholders. The seed now
creates 15 lots across both sellers and six materials (11 `AVAILABLE`, 2
`RESERVED`, 2 `SOLD`) and is idempotent on `sellerId + material + location`.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build`, then `npm run
smoke` with the server running. Smoke now has a marketplace section: auth
required, default `AVAILABLE`, material/location/q filters (case-insensitive
contains), quantity sort, pagination, invalid sort/limit → 400, detail with
seller name and no email, 401/404 cases, `/api/lots/mine` coexistence, and
cleanup. The UI was clicked through in headless Chrome: login → marketplace grid
→ material filter → location filter → quantity sort → empty state → clear →
pagination → card → detail facts + T5/T6 placeholders → back.

Gotchas:
- Marketplace list defaults to `AVAILABLE`; the UI has no status selector, but
  the API accepts `status` for smoke/admin use.
- `q` and `location` both search only `location`; both filters are ANDed.
- `pages` is clamped to at least 1, even for an empty result.
- The seed alone has 11 `AVAILABLE` lots, so the marketplace pagination controls
  only appear when more than 12 lots are available. Smoke covers pagination with
  temporary fixture lots.
- Seed lots intentionally have no photos (placeholder UI) and no `LotEvent`
  rows; timeline data is T6.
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
- Smoke creates lots for a fresh throwaway user each run. Removed smoke lots
  remain in that user's history by design.

## Next

T5 — orders and handover (FR12, FR13, FR14): place a whole-lot order (PENDING,
lot RESERVED), seller confirms (COMPLETED, lot SOLD), either side cancels a
pending order (CANCELLED, lot AVAILABLE), one pending order per lot, replace the
lot detail T5 placeholder and build `/my-orders`.

## Known issues
- Orders and officer dashboard/users/lots pages are still placeholders until
  T5–T7; the lot timeline placeholder is T6.
- Seed lots have no photos (so the placeholder path is exercised) and no
  `LotEvent` rows; T6 should handle empty histories for seeded lots.
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` is required in production.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
