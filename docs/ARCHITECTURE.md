# Architecture

EcoWaste is one Next.js app. Pages and API routes share the same deployment;
there is no separate backend.

## Folder map

```text
prisma/schema.prisma          data model, single source of truth
prisma/migrations/            committed SQL migrations
prisma/seed.ts                demo data (placeholder until T2/T3)
uploads/                      lot photos on disk (git-ignored)
scripts/smoke.mjs             API end-to-end check
src/app/(auth)/               login, register
src/app/(user)/               marketplace, lots/[id], lots/new, my-lots, my-orders, profile
src/app/officer/              dashboard, users, lots (officer-only layout)
src/app/api/<feature>/...     route.ts files
src/app/api/health/route.ts   liveness endpoint (implemented in T1)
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

Enums live only in the Prisma schema and are imported from `@prisma/client`.
The generated client is a singleton in `src/lib/db.ts`.

## Feature map

Target routes/pages for the whole project; T1 implements only `/api/health`.

| Feature | FRs | Service file | Routes | Pages |
| --- | --- | --- | --- | --- |
| Auth | FR01, FR02 | `src/features/auth/service.ts` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` | `(auth)/login`, `(auth)/register`, `(user)/profile` |
| Lots | FR03, FR04, FR09, FR10, FR11 | `src/features/lots/service.ts` | `/api/lots`, `/api/lots/[id]`, `/api/lots/[id]/remove`, `/api/uploads/[file]` | `(user)/marketplace`, `(user)/lots/[id]`, `(user)/lots/new`, `(user)/my-lots` |
| Orders | FR12, FR13, FR14 | `src/features/orders/service.ts` | `/api/orders`, `/api/orders/[id]/confirm`, `/api/orders/[id]/cancel` | `(user)/my-orders`, order actions on lot detail |
| Events | FR17, FR18, FR19 | `src/features/events/service.ts` | `/api/lots/[id]/events` | Lot timeline on `(user)/lots/[id]` |
| Admin | FR20 | `src/features/admin/service.ts` | `/api/officer/users`, `/api/officer/lots`, `/api/officer/stats` | `officer/dashboard`, `officer/users`, `officer/lots` |
| Classifier | stub (no FR) | `src/features/classifier/service.ts` | `/api/classify` (stub) | Suggestion panel on `(user)/lots/new` |

## Cross-cutting helpers

- `src/lib/http.ts` — `ApiError` and `route()` exception/JSON wrapper.
- `src/lib/auth.ts` — JWT signing/verification, httpOnly cookie session,
  `requireAuth()` / `requireRole()`.
- `src/lib/api-client.ts` — browser fetch wrapper; sends cookies, unwraps
  `{ error }`, redirects to `/login` on 401.
- `src/lib/constants.ts` — material/status labels and badge colours.
