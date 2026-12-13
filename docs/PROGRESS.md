# Progress
Update at the end of every task. Status: todo | in-progress | done

| # | Task | FRs | Status |
|---|------|-----|--------|
| T1 | Foundation: Next.js, Prisma schema, lib helpers, UI shell | - | done |
| T2 | Auth and roles | FR01, FR02 | todo |
| T3 | Create lot with manual label | FR03, FR04, FR09 | todo |
| T4 | Marketplace search and filters | FR10, FR11 | todo |
| T5 | Orders and handover | FR12, FR13, FR14 | todo |
| T6 | Lot history and timeline | FR17, FR18, FR19 | todo |
| T7 | Officer dashboard and admin | FR20 | todo |
| T8 | Hardening, smoke test, README | - | todo |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T1 complete. Next.js 16.5.1 (App Router, TypeScript, Tailwind 4), Prisma 6.19.3
with PostgreSQL, lib helpers (`db`, `http`, `auth`, `api-client`, `constants`),
event + classifier stubs, UI primitives, green landing page, and
`GET /api/health`. Migration `20261213072627_init` is committed and applied
locally.

Verify: `npx tsc --noEmit`, `npm run lint`, and `npm run build` are clean. Start
the app, then `curl http://localhost:3000/api/health` and `npm run smoke`.

Gotchas:
- Prisma is pinned to 6.x. Prisma 7 requires ESM, a custom generated-client
  output, and `@prisma/adapter-pg`; the project rules import enums from
  `@prisma/client`, so stay on 6.x unless those rules change.
- In this workspace `.env` points at a local PostgreSQL cluster on port 55432
  (the system server on 5432 is not usable by this user). README setup uses
  Docker on 5432 for a normal machine.
- Auth routes/pages and the marketplace/order pages do not exist yet, so navbar
  and landing-page links will 404 until T2–T5.

## Next

T2

## Known issues
- Seed is a placeholder until demo accounts and lots are added in T2/T3.
- Auth helper stubs use a development fallback secret outside production;
  `AUTH_SECRET` is required in production.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
