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
| T8 | Hardening, smoke test, README | - | done |
| T9 | Optional: Electron wrapper for officer area | - | todo |

## Last note

T8 complete. Hardening, seed improvements, and documentation pass.

**Seed improvements:**
- Added a 4th demo user: `user3@ecowaste.test` / `User1234!` (Jordan Lee).
- Seed now creates demo orders with correct status transitions and
  `LotEvent` rows, so a fresh database is demo-ready out of the box:
  - One COMPLETED order (Sam buys Alex's "Central market loading bay" plastic
    lot; both `ORDER_PLACED` and `HANDOVER_CONFIRMED` events logged).
  - Two PENDING orders (Jordan reserves Alex's "West end workshop" lot and
    Sam's "East depot" lot; `ORDER_PLACED` events logged).
- All 15 lots now have `LOT_CREATED` + `LABEL_SET_MANUALLY` events (skipped
  when lots already exist so re-seeding is still idempotent).

**Smoke improvements:**
- `expectStatus` now prints `PASS  <label>` on success and `FAIL  <label>` on
  failure before throwing, so every check's result is visible in the output.
- Final summary line shows elapsed time: `✓ All smoke checks passed in Xs.`
- Failure exits non-zero (was already true; now also prints `FAIL  <reason>`).

**Bug fixes:**
- `login-form.tsx`: success banner now uses `role="status"` for screen-reader
  accessibility.
- Removed leftover dead code (stray empty `response = await api(...)` call that
  was cleaned up in T6 commit, confirmed clean).

**Documentation:**
- README.md: completed with folder structure, classifier stub note, demo
  accounts table including user3, all scripts, setup instructions.
- API.md: verified accurate and complete for all implemented endpoints.
- PROGRESS.md: deduplicated the double "Known issues" and "Dependencies added"
  sections that accumulated across T6/T7.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build` all clean.
`npm run smoke` (server must be running) prints PASS/FAIL per check and exits 0.
`npm run db:seed` on a fresh DB produces users, 15 lots, 3 orders, events.

Gotchas:
- The seed is idempotent for users (upsert) and lots (findFirst+create on
  seller+material+location). Orders are idempotent on (lotId, buyerId). Re-seeding
  does not duplicate data but also does not add events to already-existing lots.
- Seed creates lots as AVAILABLE and then updates them to RESERVED/SOLD inside
  the order transactions; this correctly mirrors the domain logic.
- `GET /api/officer/stats` (original route) still exists and returns the
  old 6-field shape; `/api/admin/stats` returns the full expanded shape.
- recharts 3.11.3 Pie label renders via `PieLabelRenderProps` for type-safety.
- The linter rule `react-hooks/set-state-in-effect` forbids calling any
  `setState` synchronously in the effect body; components use `null`-initial
  state for loading, following the established codebase pattern.

## Next

T9 (optional) — Electron wrapper for the officer area. Skip unless explicitly
requested.

## Known issues
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` must be set in production.
- Abandoned photo uploads in `uploads/` are not cleaned up automatically.
- Seed lots have no photos (placeholder UI exercised); no photo clean-up
  script exists.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
- `recharts` 3.11.3 — charts on the officer dashboard (bar, doughnut, line)
