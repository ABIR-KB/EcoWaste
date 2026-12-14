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
| T9 | Optional: Electron wrapper for officer area | - | done |
| T10 | Production readiness (Vercel + Neon) | - | done |
| T11 | Demo photo links for seeded lots | - | done |

## Last note

T11 complete. Seeded lots show material-specific remote photos.

- Every demo lot in `prisma/seed.ts` uses a Wikimedia Commons image that matches
  its material (plastic bales/bottles, waste paper, cardboard, scrap metal,
  glass bottles, mixed waste). No image files are committed and user uploads
  still live in the `Photo` table.
- Re-seeding refreshes Commons/Picsum links (including on existing demo lots)
  but does not overwrite a real uploaded photo (`/api/uploads/<id>`).
- `photoPath` validation accepts either `/api/uploads/<id>` or an `https://`
  image URL (max 500 characters).
- Sources, authors, and licenses are listed in `docs/PHOTO_CREDITS.md`.
- `npm run db:seed` was run; the live marketplace shows the correct image on
  all 12 available demo cards.

Verify: run `npm run db:seed`, start the app, open `/marketplace`; each seeded
card shows an image matching its material badge. Upload a photo on `/lots/new`
and confirm it still renders from `/api/uploads/<id>`.

Gotchas:
- Demo images require internet access (Wikimedia Commons). User-uploaded
  photos do not — they are served from PostgreSQL.
- All 15 demo lots have photos, but 3 are `SOLD`/`RESERVED`, so the marketplace
  shows 12 cards.

## Previous note (T10)

T10 complete. Production readiness for Vercel + Neon.

- Photos are stored as `Photo` rows (`id`, `data` Bytes, `mimeType`,
  `createdAt`) instead of files in `uploads/`. `POST /api/classify` writes the
  row and returns `photoPath` `/api/uploads/<id>`. `GET /api/uploads/[id]`
  reads from the database with the stored Content-Type and
  `Cache-Control: public, max-age=31536000, immutable`. Max upload size is
  4 MB (validation + create-lot UI copy).
- Prisma datasource has `directUrl = env("DIRECT_URL")`. `.env.example`
  documents it. `package.json` has `"postinstall": "prisma generate"`.
- Session cookie `Secure` is production-only. Missing `AUTH_SECRET` or
  `JWT_SECRET` throws at module load in production.
- Seed does not reference disk files. Local `uploads/` is gone.

Verify: `npx tsc --noEmit`, `npm run lint`, `npm run build`, upload a photo
on `/lots/new` and confirm it displays, `npm run smoke`.

Gotchas:
- Neon: pooled URL → `DATABASE_URL`, direct URL → `DIRECT_URL`. Locally they
  can be the same.
- Vercel request bodies cap at 4.5 MB; keep uploads at 4 MB.
- Abandoned `Photo` rows are not garbage-collected.

## Previous note (T9)

T9 complete. Electron officer console added at `desktop/`.

`desktop/package.json` declares Electron ^45 as a dev dependency and exposes
one script: `npm start`. `desktop/main.js` is the entire app — 115 lines, no
duplication of Next.js code. It:

- Opens a 1280×820 `BrowserWindow` (min 800×600) titled
  "EcoWaste Officer Console". The title is frozen via `page-title-updated` so
  individual pages cannot overwrite it.
- Loads `${APP_URL}/officer/dashboard` on start, where `APP_URL` defaults to
  `http://localhost:3000` and can be overridden via the `APP_URL` environment
  variable.
- Shows a friendly inline HTML error page with a Retry button when the server
  is unreachable at launch, rather than a blank window.
- Builds a menu with three sections: **View** (Dashboard/Users/Lots shortcuts,
  reload, DevTools), **Window** (minimise/zoom/close), **Help** (open in browser,
  API health check). macOS gets a standard app menu prepended automatically.
- `desktop/node_modules` is git-ignored via the root `.gitignore`.
- README.md updated with setup + run instructions and `APP_URL` override docs.

Verify: `cd desktop && npm install && npm start` (with the Next.js server
running) opens the window at `/officer/dashboard`. Stopping the Next.js server
before launching shows the error page. `Cmd/Ctrl+1/2/3` navigates between the
three officer pages.

Gotchas:
- The desktop app has no authentication of its own; it relies entirely on the
  browser session cookie set by the Next.js login page.
- `nodeIntegration: false` and `contextIsolation: true` are kept as defaults —
  no Node APIs are exposed to the renderer.
- On Linux the window close button quits the app; on macOS the app stays in the
  dock until Cmd+Q (standard macOS behaviour).

## Next

Deploy to Vercel with a Neon database (`DATABASE_URL`, `DIRECT_URL`,
`AUTH_SECRET`). Run `npx prisma migrate deploy` against Neon.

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

## Known issues
- Auth helper uses a development fallback secret outside production;
  `AUTH_SECRET` (or `JWT_SECRET`) must be set in production.
- Abandoned `Photo` rows are not cleaned up automatically.

## Dependencies added
- `@prisma/client` 6.19.3 + `prisma` 6.19.3 — ORM and migrations
- `zod` 4.6.7 — request validation
- `jose` 6.3.1 — session JWT
- `bcryptjs` 3.0.3 — password hashing (types included in package)
- `tsx` 4.23.16 (dev) — run `prisma/seed.ts`
- `recharts` 3.11.3 — charts on the officer dashboard (bar, doughnut, line)
