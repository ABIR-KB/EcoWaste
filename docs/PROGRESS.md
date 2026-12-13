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
| T7 | Officer dashboard and admin | FR20 | todo |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T6 complete. The lot history timeline is fully implemented end-to-end.

`GET /api/lots/[id]/timeline` (auth-required) returns events for a lot in
chronological order (`createdAt asc, id asc`). Each event exposes `{ id, type,
note, actorName, createdAt }`; actor emails and ids are never returned.
Returns 400 for a non-numeric id and 404 for a missing lot.

All lot state changes were audited against T3 and T5 — every transition already
had a matching `logEvent` call inside its transaction:
- Create → `LOT_CREATED` + `LABEL_SET_MANUALLY` / `LABEL_CONFIRMED` /
  `LABEL_CORRECTED` based on the AI suggestion.
- Edit → `LOT_UPDATED`. Removal → `LOT_REMOVED`.
- Order → `ORDER_PLACED`. Handover → `HANDOVER_CONFIRMED`. Cancel →
  `ORDER_CANCELLED`.

`src/features/events/components/Timeline.tsx` renders a vertical icon+colour
timeline with relative and absolute timestamps, loading skeletons, an error
retry, and an empty-state message. It is embedded in the lot detail page inside
`id="history"` and auto-scrolls when the URL hash is `#history`. `/my-lots`
rows and `/my-orders` cards link to `/lots/[id]#history`.

Seeded lots have no `LotEvent` rows by design; their timeline shows the empty
state.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build` all clean. `npm run
smoke` runs 109 checks including a full timeline section: create (2 events),
invalid id 400, missing 404, order placed (3 events), cancel (4 events),
re-order (5 events), handover (6 events), sequence check, shape check,
chronological order check, actor name check, no-email leak, and repeatability
check.

Gotchas:
- `LotEvent` has no delete/update helpers and no route that mutates events.
  Append-only by construction.
- Seed lots have no events; the timeline empty state is intentional, not a bug.
- The Timeline component uses `useEffect` to scroll to `#history` after mount
  because the section doesn't exist at SSR time and the native anchor jump
  fires too early.
- Smoke test uses seed users `user1@ecowaste.test` / `user2@ecowaste.test`
  (Alex Rivera / Sam Chen) for the timeline section; their names appear in
  event note assertions.

## Next

T7 — Officer dashboard and admin (FR20): officer-only pages at `officer/`,
user list, lot list, platform stats. `GET /api/officer/stats` already exists;
add `GET /api/officer/users` and `GET /api/officer/lots`, and build out the
officer layout pages.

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
