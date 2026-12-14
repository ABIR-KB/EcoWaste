# Architecture

EcoWaste is one Next.js app. Pages and API routes share the same deployment;
there is no separate backend.

## Folder map

```text
prisma/schema.prisma          data model, single source of truth
prisma/migrations/            committed SQL migrations
prisma/seed.ts                demo accounts (officer + two users) and 15 lots
scripts/smoke.mjs             API end-to-end check
src/app/(auth)/               login, register (redirects signed-in users)
src/app/(user)/               marketplace, lots/[id], lots/new, my-lots, my-orders, profile
src/app/officer/              dashboard, users, lots (officer-only layout)
src/app/api/<feature>/...     route.ts files
src/app/api/health/route.ts   liveness endpoint (implemented in T1)
src/app/api/me/route.ts       current-user profile (implemented in T2)
src/app/api/lots/...          listings, own lots, marketplace feed, detail, edits/removal (T3, T4)
src/app/api/orders/...        place, list, confirm handover, cancel (T5)
src/app/api/classify/route.ts photo upload + classifier stub (T3)
src/app/api/uploads/[id]/     Photo bytes from the database (T3)
src/features/<feature>/       service.ts, schema.ts, components/
src/components/ui/            shared primitives
src/components/layout/        Navbar, OfficerSidebar
src/lib/                      db.ts, auth.ts, http.ts, api-client.ts, constants.ts
docs/                         architecture, API registry, progress
```

Features are: `auth`, `lots`, `orders`, `events`, `admin`, `classifier`.

## Layering

```text
Page / Component
      ↓
src/lib/api-client.ts
      ↓
src/app/api/**/route.ts
      ↓
src/features/<feature>/service.ts
      ↓
Prisma (src/lib/db.ts)
```

Rules:

- Pages and components never import Prisma or feature services.
- Route files stay thin: `route()` wrapper, auth/role check, zod parse, one
  service call, JSON response.
- Business rules and all database access live in the feature service.
- Every lot state change runs in `prisma.$transaction` and calls
  `logEvent()` in the same transaction.
- Route protection uses server layouts (`getSession` + redirect) and helper
  checks. There is no Next.js middleware.
- Errors are thrown as `ApiError(status, message)`; responses use
  `{ "error": "..." }`. Successful responses are plain JSON.

## Data model

`prisma/schema.prisma` is the source of truth.

- **User** — `id`, unique `email`, `passwordHash`, `role` (`USER` | `OFFICER`),
  `isActive`, `createdAt`. Users both sell and buy; officers come from the seed.
- **Lot** — seller, `material`, positive `quantity`, `unit` (default `kg`),
  `location`, optional `photoPath`, optional `aiLabel`/`aiConfidence`, `status`
  (`AVAILABLE` | `RESERVED` | `SOLD` | `REMOVED`), timestamps. Indexed by
  material and status.
- **Order** — one whole lot, buyer, status
  (`PENDING` | `COMPLETED` | `CANCELLED`), timestamps. Indexed by lot.
- **LotEvent** — append-only timeline entry for a lot: event type, actor, note,
  timestamp. Indexed by lot.
- **Photo** — uploaded image bytes (`data`), `mimeType`, and `createdAt`. Lots
  store `photoPath` as `/api/uploads/<id>` rather than a filesystem path.
  Seeded demo lots use material-specific Wikimedia Commons URLs instead of
  committed image files.

Enums live only in the Prisma schema and are imported from `@prisma/client`.
The generated client is a singleton in `src/lib/db.ts`.

## Auth and roles

Implemented in T2 with `src/lib/auth.ts` and `src/features/auth/`.

- Login verifies the bcrypt hash, rejects inactive accounts, and signs a 1-day
  HS256 JWT (`sub` = user id, `role`) with jose. The token lives only in the
  `ecowaste_session` httpOnly, SameSite=Lax cookie.
- `getSession()` verifies the JWT and returns `{ userId, role }` or `null`.
  `requireAuth()` throws 401; `requireRole()` throws 401/403. Routes use these
  helpers; checked-in user data is re-read from the database by the service.
- Pages are guarded in server layouts: `(user)/layout.tsx` redirects signed-out
  visitors to `/login`; `officer/layout.tsx` also redirects non-officers to
  `/marketplace`. `(auth)/layout.tsx` sends signed-in users to their home area.
  There is no middleware.
- Login redirects USER to `/marketplace` and OFFICER to `/officer/dashboard`.
  The Navbar is a server component: it reads the session and shows public,
  user, or officer links plus the logout button.
- Public registration always creates USER. Seed accounts:
  `officer@ecowaste.test / Officer123!`, `user1@ecowaste.test` and
  `user2@ecowaste.test` / `User1234!`.

## Lots and photos

Implemented in T3 with `src/features/lots/` and `src/features/classifier/`.

- `POST /api/classify` validates an uploaded image (JPG/PNG/WebP, ≤ 4 MB),
  stores it as a `Photo` row, then calls the classifier stub. The stub returns
  no label; the user always confirms the material. The lot stores `photoPath`
  (`/api/uploads/<id>`) plus optional `aiLabel` and `aiConfidence`.
- `GET /api/uploads/[id]` reads the `Photo` row and returns the bytes with the
  stored content type. Ids are validated against a strict pattern, so
  traversal is impossible. Photos are public so marketplace cards can show
  them without an extra session check. There is no local `uploads/` directory.
  Seeded demo lots use material-specific
  `https://thumb.wikimedia.org/...` links, which the marketplace renders
  directly; real uploads always use `/api/uploads/<id>`. Credits and licenses
  are listed in `docs/PHOTO_CREDITS.md`.
- Creating a lot and logging `LOT_CREATED` plus exactly one of
  `LABEL_SET_MANUALLY`, `LABEL_CONFIRMED`, `LABEL_CORRECTED` happen in one
  transaction.
- Editing (`quantity`, `location`) and removal are owner-only and only while
  the lot is `AVAILABLE`. The service uses a conditional `updateMany` and logs
  `LOT_UPDATED` / `LOT_REMOVED` in the same transaction. Removal sets status
  `REMOVED`; rows are never hard-deleted.
- `/lots/new` is a two-step client form (photo upload/preview, then label and
  details). `/my-lots` lists every status and offers inline edit/remove while
  available.

## Marketplace and lot detail

Implemented in T4 with `src/features/lots/service.ts` and
`src/features/lots/components/`.

- `GET /api/lots` is the marketplace feed. `listLots()` builds a Prisma `where`
  from `material`, case-insensitive `location`/`q` contains filters (combined
  with `AND`), and `status` (default `AVAILABLE`). `sort=newest` orders by
  `createdAt`, `sort=quantity` orders by quantity descending then newest. The
  page is fetched with `skip`/`take` in one `$transaction` with `count()`, and
  `pages` is clamped to at least 1. The select projection includes only the
  seller's `name`, never email or seller id.
- `GET /api/lots/[id]` selects one lot with the same seller-safe projection plus
  `sellerId`, `aiLabel`, `aiConfidence` and `updatedAt`. The static
  `/api/lots/mine` route still wins over the dynamic `[id]` segment.
- `/marketplace` is a client component (`marketplace-browser`) that calls
  `apiClient` on mount and whenever applied filters or the page change. The
  form applies material/location/sort on submit, resets to page 1, and shows
  loading, error, empty, and no-photo placeholder states. Pagination is
  client-side Previous/Next over the API's `page`/`pages`.
- `/lots/[id]` (`lot-detail`) loads the detail endpoint and shows photo,
  material/status badges, quantity, location, seller, dates, the order panel
  and the lot history timeline.
- The seed adds 15 varied demo lots (11 `AVAILABLE`, 2 `RESERVED`, 2 `SOLD`)
  across both demo sellers. It is idempotent via `sellerId + material +
  location`, so re-running the seed does not duplicate lots.

## Orders and handover

Implemented in T5 with `src/features/orders/`.

- `POST /api/orders` reserves a whole lot. Inside one transaction `placeOrder()`
  checks the lot and seller, conditionally updates the lot from `AVAILABLE` to
  `RESERVED` with `updateMany` (`count === 1`), creates a `PENDING` order and
  logs `ORDER_PLACED`. The conditional update is the only double-order guard:
  two concurrent buyers cannot both reserve the same lot, and the loser gets
  409.
- `PATCH /api/orders/[id]/confirm-handover` is seller-only. It conditionally
  updates the order from `PENDING` to `COMPLETED` with `completedAt`, moves the
  lot from `RESERVED` to `SOLD`, and logs `HANDOVER_CONFIRMED` in the same
  transaction.
- `PATCH /api/orders/[id]/cancel` accepts the buyer or the seller. It
  conditionally updates the order from `PENDING` to `CANCELLED`, restores the
  lot from `RESERVED` to `AVAILABLE`, and logs `ORDER_CANCELLED`.
- `GET /api/orders/mine?as=buyer|seller` uses `buyerId` or `lot.sellerId` as the
  filter, newest first. The projection includes a lot summary and only the
  other party's name, never an email.
- The lot detail order panel now places orders with a confirmation dialog. It
  shows explicit messages for the seller's own lot, a reserved lot, a sold lot
  and a removed listing, and refreshes the lot status on success.
- `/my-orders` has buyer and seller tabs. Pending buyer orders offer cancel;
  pending seller orders offer confirm handover and cancel. Actions use confirm
  dialogs, update the affected card in place and show success/error toasts.
- Order events use human-readable notes: `Order placed by <name>.`,
  `Handover confirmed by <name>.`, `Order cancelled by <name>.`

## Lot history and timeline

Implemented in T6 with `src/features/events/`.

- `LotEvent` is append-only. `logEvent(tx, lotId, type, actorId, note)` is the
  only writer; there are no update or delete helpers, and no route mutates or
  removes events. Every lot state change logs inside the same transaction as
  the change it describes:
  - create → `LOT_CREATED` plus `LABEL_SET_MANUALLY`, `LABEL_CONFIRMED` or
    `LABEL_CORRECTED` depending on the AI suggestion,
  - edit → `LOT_UPDATED`,
  - removal → `LOT_REMOVED`,
  - order → `ORDER_PLACED`; handover → `HANDOVER_CONFIRMED`; cancel →
    `ORDER_CANCELLED`.
- Event notes are human-readable sentences naming the material/quantity or the
  actor, e.g. `Material set manually to Paper.` and
  `Handover confirmed by Alex Rivera.`
- `GET /api/lots/[id]/timeline` requires a session, validates the id, 404s for
  missing lots, and returns events oldest first (`createdAt asc, id asc`). Each
  event exposes `{ id, type, note, actorName, createdAt }`; actor emails and ids
  are never returned.
- `src/features/events/components/Timeline.tsx` renders a vertical timeline
  with an icon and colour style per `EventType`, the readable note, the actor's
  name, both a relative and an absolute timestamp, and loading/error/empty
  states. It lives in the `id="history"` section of the lot detail page and
  scrolls itself into view when the URL hash is `#history`, because the lot
  detail loads on the client and the anchor does not exist at navigation time.
- `/my-lots` rows and `/my-orders` cards link to `/lots/[id]#history` so a
  seller or buyer can jump straight to the history of the related lot.
- Seeded lots have no `LotEvent` rows by design; their timeline shows
  `No history has been recorded for this lot yet.`

## Officer area

Implemented in T7 with `src/features/admin/`.

- All `/api/admin/*` routes enforce `requireRole(Role.OFFICER)` — 401 without
  cookie, 403 for USER.
- `GET /api/admin/stats` returns expanded platform data: total and active user
  counts, total and available lot counts, total and pending order counts, plus
  aggregated chart data: kg and lot count per material (`groupBy`), lot count
  per status, order count per status, and lots created per day for the last 14
  days (zero-filled to always return 14 entries).
- `GET /api/admin/users` lists all users with a lot count (`_count: { lots }`)
  and supports name/email search and pagination.
- `PATCH /api/admin/users/[id]` toggles `isActive`. An officer cannot change
  their own status (403) and cannot modify other officers (403).
- `GET /api/admin/lots` lists all lots across all statuses with optional
  `material`, `status`, and `q` (location substring) filters.
- `PATCH /api/admin/lots/[id]/remove` sets `REMOVED`, logs `LOT_REMOVED` with
  the officer as actor, and rejects `SOLD` and already-`REMOVED` lots (409).
- `src/components/layout/officer-sidebar.tsx` is a client component that uses
  `usePathname` for active-link highlighting. The officer layout wraps children
  in a flex container with the sidebar on the left.
- `/officer/dashboard` renders stat cards and three recharts charts (bar for kg
  by material, doughnut for lots by status, line for lots per day). Charts are
  isolated in `src/features/admin/components/admin-charts.tsx` (`"use client"`)
  so the page component itself can remain a server component.
- `/officer/users` has debounced search, paginated table, and
  activate/deactivate toggle with toast feedback.
- `/officer/lots` has material/status/location filters, paginated table, a
  Timeline link to `/lots/[id]#history`, and a two-step remove action.

## Feature map

Target routes/pages for the whole project. T1 implements `/api/health`; T2
implements auth, `/api/me`, and officer stats; T3 implements lots, uploads and
the classifier stub; T4 implements the marketplace feed and lot detail; T5
implements orders and handover; T6 implements the lot timeline; T7 implements
the officer admin area.

| Feature | FRs | Service file | Routes | Pages |
| --- | --- | --- | --- | --- |
| Auth | FR01, FR02 | `src/features/auth/service.ts` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/me` | `(auth)/login`, `(auth)/register`, `(user)/profile` |
| Lots | FR03, FR04, FR09, FR10, FR11 | `src/features/lots/service.ts` | `/api/lots`, `/api/lots/mine`, `/api/lots/[id]`, `/api/classify`, `/api/uploads/[id]` | `(user)/marketplace`, `(user)/lots/[id]`, `(user)/lots/new`, `(user)/my-lots` |
| Orders | FR12, FR13, FR14 | `src/features/orders/service.ts` | `/api/orders`, `/api/orders/[id]/confirm`, `/api/orders/[id]/cancel` | `(user)/my-orders`, order actions on lot detail |
| Events | FR17, FR18, FR19 | `src/features/events/service.ts` | `/api/lots/[id]/timeline` | Lot timeline on `(user)/lots/[id]`; history links from `my-lots` and `my-orders` |
| Admin | FR20 | `src/features/admin/service.ts` | `/api/admin/stats`, `/api/admin/users`, `/api/admin/users/[id]`, `/api/admin/lots`, `/api/admin/lots/[id]/remove` | `officer/dashboard`, `officer/users`, `officer/lots` |
| Classifier | stub (no FR) | `src/features/classifier/service.ts` | `/api/classify` (stub) | Suggestion panel on `(user)/lots/new` |

## Cross-cutting helpers

- `src/lib/http.ts` — `ApiError` and `route()` exception/JSON wrapper.
- `src/lib/auth.ts` — JWT signing/verification, httpOnly cookie session,
  `requireAuth()` / `requireRole()`.
- `src/lib/api-client.ts` — browser fetch wrapper; sends cookies, unwraps
  `{ error }`, redirects to `/login` on 401.
- `src/lib/constants.ts` — material/status labels and badge colours.
