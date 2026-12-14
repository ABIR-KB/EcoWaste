# EcoWaste

Municipal waste and recycling marketplace built as a university course project.
Users list whole lots of recyclable material; other users reserve and collect
them. Officers get a small admin area to monitor the platform and manage users
and lots.

## Stack

Next.js 16 (App Router, TypeScript, `src/`), Tailwind CSS 4, PostgreSQL,
Prisma 6, zod, jose, bcryptjs, recharts. One app: pages, API routes, and
database access all live here — no separate backend.

## Setup

Prerequisites: Node.js 22+, npm, and PostgreSQL (Docker is the quickest option).

1. Start PostgreSQL:

   ```bash
   docker run --name ecowaste-db \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=ecowaste \
     -p 5432:5432 -d postgres:16-alpine
   ```

2. Create your environment file and set a real `AUTH_SECRET`. Locally,
   `DIRECT_URL` can match `DATABASE_URL`.

   ```bash
   cp .env.example .env
   # edit .env and replace AUTH_SECRET with a long random string
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Apply the database schema and seed demo data:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>. The API health check is at
   `/api/health`.

6. For a production build:

   ```bash
   npm run build
   npm start
   ```

## Deploy (Vercel + Neon)

Photos live in PostgreSQL (`Photo` rows), so the app has no local-disk
dependency and can run on Vercel's serverless filesystem.

1. Create a Neon project. Use the **pooled** connection string as
   `DATABASE_URL` (the host usually contains `-pooler`) and the **direct**
   connection string as `DIRECT_URL` (no `-pooler`). Prisma migrations need
   `DIRECT_URL`.
2. Generate a long random `AUTH_SECRET`. Production refuses to start without
   it (or `JWT_SECRET`) and sets the session cookie `Secure`.
3. Import this repo into Vercel. Set `DATABASE_URL`, `DIRECT_URL`, and
   `AUTH_SECRET` in the project environment. `npm install` runs
   `prisma generate` via `postinstall`.
4. Apply migrations to Neon once (from your machine or a one-off command),
   then seed if you want demo accounts:

   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

5. Deploy. The default build script is `prisma generate && next build`.

## Demo accounts

Created by `npm run db:seed`:

| Role | Email | Password | Name |
| --- | --- | --- | --- |
| Officer | `officer@ecowaste.test` | `Officer123!` | Dana Brooks |
| User | `user1@ecowaste.test` | `User1234!` | Alex Rivera |
| User | `user2@ecowaste.test` | `User1234!` | Sam Chen |
| User | `user3@ecowaste.test` | `User1234!` | Jordan Lee |

The seed also creates 15 demo lots with material-specific Wikimedia Commons
photo links, a completed handover order, and two pending orders — so the
marketplace, My orders, and the lot timelines all show real data on first run.

Public registration creates USER accounts only; officers come from the seed.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Generate Prisma Client and build for production |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create and apply Prisma migrations |
| `npm run db:seed` | Seed demo users, lots, and orders |
| `npm run db:generate` | Regenerate Prisma Client without migrating |
| `npm run db:studio` | Open Prisma Studio |
| `npm run smoke` | End-to-end API smoke checks (server must be running) |

## Folder structure

```
prisma/
  schema.prisma       data model — single source of truth for all types
  seed.ts             demo data: 4 users, 15 lots, 3 orders with events
  migrations/         applied SQL migrations

scripts/
  smoke.mjs           end-to-end API checks (health → auth → lots → orders → …)

src/
  app/
    (auth)/           login, register pages (public layout)
    (user)/           marketplace, lots, my-lots, my-orders, profile (user layout)
    officer/          dashboard, users, lots (officer-only layout + sidebar)
    api/              all API route handlers (thin wrappers ~30 lines each)
    layout.tsx        root layout: Navbar + footer
    page.tsx          home/landing page

  features/
    auth/             register, login, logout, profile — service, schema, components
    lots/             create, list, update, remove lots — service, schema, components
    orders/           place order, confirm handover, cancel — service, schema, components
    events/           append-only event log — service, Timeline component
    admin/            officer stats, user/lot management — service, schema, components
    classifier/       AI classification stub (see note below)

  components/
    ui/               Badge, Button, Card, Input, Select, Table, Pagination, Toast
    layout/           Navbar, OfficerSidebar, PagePlaceholder

  lib/
    db.ts             Prisma client singleton
    auth.ts           JWT session helpers (signSession, getSession, requireAuth, requireRole)
    http.ts           route() wrapper and ApiError
    api-client.ts     browser fetch wrapper (apiClient.get/post/patch/delete)
    constants.ts      display labels and badge colours for all enums

docs/                 ARCHITECTURE.md, API.md, PROGRESS.md
```

## AI classification

AI classification is intentionally a stub in this project. The classifier
always returns `{ label: null, confidence: 0, stub: true }` — the user always
selects the material themselves.

To plug in a real model, replace the `classify()` function in
**`src/features/classifier/service.ts`**. The function signature is:

```ts
export async function classify(imagePath: string): Promise<{
  label: Material | null;
  confidence: number;
  stub: boolean;
}>;
```

The photo is already stored as a `Photo` row before `classify()` is called
(`imagePath` is `/api/uploads/<id>`). Return a `Material` enum value and a
0–1 confidence score; the user can confirm or override the suggestion in the
create-lot form.

## Notes

- Never commit `.env`; keep `.env.example` current.
- Lot photos are stored as `Photo` rows in PostgreSQL and served from
  `/api/uploads/<id>`. Max upload size is 4 MB (under Vercel's 4.5 MB body
  limit). Seeded demo lots use external Wikimedia Commons image links (one per
  material) so no photo files are committed; see `docs/PHOTO_CREDITS.md`.
- Architecture decisions, full API reference, and task progress are in `docs/`.
- See `AGENTS.md` for the layering rules and definition of done.

## Electron officer console

`desktop/` is a minimal Electron wrapper that opens the officer area in a
dedicated desktop window. It does not duplicate any Next.js code — it simply
loads the running web server.

**Setup** (run once, inside `desktop/`):

```bash
cd desktop
npm install
```

**Run** (the Next.js server must already be running):

```bash
# Terminal 1 — start the web server
npm run dev          # or: npm run build && npm start

# Terminal 2 — launch the desktop app
cd desktop
npm start
```

The window opens at `http://localhost:3000/officer/dashboard` by default.
To point it at a different host set `APP_URL` before launching:

```bash
APP_URL=http://192.168.1.10:3000 npm start
```

The app menu has three sections:

- **View** — navigate to Dashboard / Users / Lots (Cmd/Ctrl+1/2/3), reload,
  force-reload, and toggle DevTools.
- **Window** — minimise, zoom, close.
- **Help** — open the officer dashboard or the API health check in the system
  browser.

If the server is unreachable when the window opens, an inline error page with
a Retry button is shown instead of a blank white screen.
