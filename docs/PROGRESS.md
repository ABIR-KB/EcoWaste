# Progress
Update at the end of every task. Status: todo | in-progress | done

| # | Task | FRs | Status |
|---|------|-----|--------|
| T1 | Foundation: Next.js, Prisma schema, lib helpers, UI shell | - | done |
| T2 | Auth and roles | FR01, FR02 | done |
| T3 | Create lot with manual label | FR03, FR04, FR09 | done |
| T4 | Marketplace search and filters | FR10, FR11 | done |
| T5 | Orders and handover | FR12, FR13, FR14 | done |
| T6 | Lot history and timeline | FR17, FR18, FR19 | todo |
| T7 | Officer dashboard and admin | FR20 | todo |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T5 complete. The whole-lot order lifecycle works end-to-end. `POST /api/orders`
takes `{ lotId }`, rejects the seller's own lot (403), non-`AVAILABLE` lots
(409) and missing lots (404), then reserves the lot and creates a `PENDING`
order in one transaction. `PATCH /api/orders/[id]/confirm-handover` is
seller-only and completes a pending order (`COMPLETED` + `completedAt`) and
marks the lot `SOLD`. `PATCH /api/orders/[id]/cancel` accepts the buyer or
seller, cancels a pending order and restores the lot to `AVAILABLE`.
`GET /api/orders/mine?as=buyer|seller` (default `buyer`) returns newest-first
orders with a lot summary and only the other party's name. Every action logs
`ORDER_PLACED`, `HANDOVER_CONFIRMED` or `ORDER_CANCELLED` in the same
transaction with human-readable notes (`Order placed by <name>.`, etc.). The lot
detail page has a working Order button with a confirmation dialog and explicit
owner/reserved/sold/removed messages. `/my-orders` has "Orders I placed" and
"Orders for my lots" tabs, status badges, buyer cancel, seller confirm/cancel,
confirm dialogs and toasts.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build`, then `npm run
smoke` with the server running. Smoke now has an orders section: auth, invalid
`as`, own-lot 403, happy-path place → seller confirm → SOLD, double order and
reserved-lot 409s, buyer/seller list contents and privacy, outsider/buyer
confirm 403s, buyer and seller cancel → AVAILABLE, completed-order 409s, missing
order 404s, and cleanup. Event notes were checked directly in PostgreSQL. The UI
was clicked through in headless Chrome as buyer and seller: order → reserved →
buyer cancel → available again, order → owner/reserved messages → seller tab →
confirm handover → completed/sold, with toasts and no actions left on completed
or sold cards.

Gotchas:
- The double-order guard is the conditional `updateMany` on the lot
  (`status = AVAILABLE`, `count === 1`). `Order` has no database-level unique
  constraint for pending orders; the lot status is the lock.
- Cancelling always restores the lot to `AVAILABLE`, whether the buyer or seller
  cancels. Completed orders cannot be cancelled or confirmed again (409).
- `GET /api/orders/mine` exposes only `otherPartyName` (seller for buyers, buyer
  for sellers); no emails or extra user data.
- Order events are written now but there is no events endpoint yet; the lot
  timeline is T6.
- The smoke happy path leaves one `SOLD` order fixture per run because sold lots
  cannot be removed. The default marketplace excludes it, but `status=SOLD`
  grows over time.
- Seed lots intentionally have no photos (placeholder UI) and no `LotEvent`
  rows; timeline data is T6.
- Prisma is pinned to 6.x. Prisma 7 requires ESM, a custom generated-client
  output, and `@prisma/adapter-pg`; the project rules import enums from
  `@prisma/client`, so stay on 6.x unless those rules change.
- In this workspace `.env` points at a local PostgreSQL cluster on port 55432
  (the system server on 5432 is not usable by this user). README setup uses
  Docker on 5432 for a normal machine.
- Lot photos live on local disk in `uploads/` (git-ignored). Abandoned uploads
  are not cleaned up; a multi-instance deployment would need object storage.
- Login/logout use `window.location.replace` so the server-rendered Navbar
  refreshes; plain client navigation would leave stale role links.

## Next

T6 — lot history and timeline (FR17, FR18, FR19): add `GET
/api/lots/[id]/events`, replace the lot detail timeline placeholder with the
real event history, and make sure existing order events appear with readable
labels and notes.

## Known issues
- The lot timeline is still a placeholder until T6; the officer
  dashboard/users/lots pages are still placeholders until T7.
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
