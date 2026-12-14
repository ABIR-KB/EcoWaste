# EcoWaste

Municipal waste and recycling marketplace built as a university course project.
Users list whole lots of recyclable material; other users reserve and collect
them. Officers get a small admin area to monitor the platform and manage users
and lots.

## Stack

Two apps in one repo:

- **Frontend** — `frontend/`, Next.js 16 (App Router, TypeScript, `src/`),
  Tailwind CSS 4, recharts. It is UI only: every call goes through
  `frontend/src/lib/api-client.ts`.
- **Backend** — `backend/`, a standalone Express 5 + TypeScript REST API with
  PostgreSQL, Prisma 6, zod, jose (JWT in an httpOnly cookie), bcryptjs, and
  multer. It owns every `/api/*` route, all business rules, the database, and
  photo storage.

The browser always talks to the Next.js origin. `frontend/next.config.ts`
rewrites `/api/:path*` to `${BACKEND_URL}/api/:path*` (default
`http://localhost:4000`), so the session cookie stays same-origin and no CORS
handling is needed in the browser. Uploaded photos are served through the same
rewrite.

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

2. Create both environment files:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

   Edit `backend/.env`: set `DATABASE_URL` / `DIRECT_URL` to your PostgreSQL
   instance and choose a long random `JWT_SECRET`. The frontend only needs
   `BACKEND_URL`; it defaults to `http://localhost:4000`.

3. Install dependencies. The root package only holds the dev helper
   (`concurrently`); each app has its own dependencies:

   ```bash
   npm install
   cd backend && npm install && cd ..
   cd frontend && npm install && cd ..
   ```

4. Apply the database schema and seed demo data:

   ```bash
   cd backend
   npm run db:migrate
   npm run db:seed
   cd ..
   ```

5. Start the API and the frontend in two terminals:

   ```bash
   # Terminal 1 — Express API on http://localhost:4000
   cd backend && npm run dev

   # Terminal 2 — Next.js on http://localhost:3000
   cd frontend && npm run dev
   ```

   API health: <http://localhost:4000/api/health>. The frontend also exposes it
   at <http://localhost:3000/api/health> through the rewrite.

6. Production builds:

   ```bash
   cd backend && npm run build && npm start
   cd frontend && npm run build && npm start
   ```

   Set `BACKEND_URL` before `npm run build` in `frontend/`: Next compiles the
   rewrite destination into the build output.

## Demo accounts

Created by `npm run db:seed` in `backend/`:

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

Frontend (`cd frontend`):

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server with hot reload on `:3000` |
| `npm run build` | Production build |
| `npm start` | Run the production frontend on `:3000` |
| `npm run lint` | ESLint |

Backend (`cd backend`):

| Command | Purpose |
| --- | --- |
| `npm run dev` | Express API with hot reload on `:4000` |
| `npm run build` | Generate Prisma Client and compile to `dist/` |
| `npm start` | Run the compiled API |
| `npm run db:migrate` | Create and apply Prisma migrations |
| `npm run db:seed` | Seed demo users, lots, and orders |
| `npm run db:generate` | Regenerate Prisma Client from the schema |
| `npm run db:studio` | Open Prisma Studio |
| `npm run smoke` | End-to-end API checks (API must be running) |

## Folder structure

```
backend/
  package.json        Express API scripts and dependencies
  tsconfig.json       NodeNext ESM build → dist/
  .env.example        DATABASE_URL, DIRECT_URL, JWT_SECRET, PORT,
                      FRONTEND_ORIGIN, NODE_ENV
  prisma/
    schema.prisma     data model — single source of truth for all types
    seed.ts           demo data: 4 users, 15 lots, 3 orders with events
    migrations/       applied SQL migrations
  scripts/
    smoke.mjs         end-to-end API checks (health → auth → lots → orders → …)
  src/
    server.ts         express.json, cookieParser, CORS, routers, listen
    env.ts            loads backend/.env without dotenv
    routes/           thin Express routers mounted under /api
    features/         service.ts + schema.ts + types.ts for auth, lots, orders,
                      events, admin, classifier
    lib/              db.ts, auth.ts, http.ts, constants.ts
  uploads/            ignored placeholder (photos are stored in PostgreSQL)

frontend/
  package.json        Next.js scripts and dependencies (no Prisma)
  next.config.ts      /api/:path* rewrite to ${BACKEND_URL}
  .env.example        BACKEND_URL
  src/
    app/
      (auth)/         login, register pages (public layout)
      (user)/         marketplace, lots, my-lots, my-orders, profile
      officer/        dashboard, users, lots (officer-only layout + sidebar)
      layout.tsx      root layout: Navbar + footer
      page.tsx        home/landing page

    features/
      auth/           login/profile components
      lots/           marketplace, lot detail, create/edit UI
      orders/         buyer/seller order UI
      events/         Timeline component
      admin/          officer dashboard/charts/views

    components/
      ui/             Badge, Button, Card, Input, Select, Table, Pagination, Toast
      layout/         Navbar, OfficerSidebar, PagePlaceholder

    lib/
      api-client.ts   browser fetch wrapper (same-origin /api paths, cookies)
      session.ts      server-side GET /api/me with the forwarded cookie
      types.ts        string unions + API response types (no @prisma/client)
      constants.ts    display labels and badge colours for all enums

  desktop/            optional Electron officer console (loads :3000)

docs/                 ARCHITECTURE.md, API.md, PROGRESS.md, RUNNING.md,
                      PHOTO_CREDITS.md
```

## Architecture rules

```text
Page / Component
      ↓
frontend/src/lib/api-client.ts
      ↓  same-origin /api request (Next rewrite) + session cookie
backend/src/routes/<feature>.routes.ts
      ↓
backend/src/features/<feature>/service.ts
      ↓
Prisma → PostgreSQL
```

- Pages and components never import Prisma, services, or backend code.
- Express routers stay thin: auth/role middleware, zod parse, one service call,
  JSON response.
- Business rules and all database access live in the backend.
- Prisma enums are the source of truth in the backend; the frontend mirrors
  them as string unions in `frontend/src/lib/types.ts`.
- Server layouts guard pages with `getSession()` from
  `frontend/src/lib/session.ts`, which calls `GET /api/me` and forwards the
  incoming `Cookie` header. There is no Next.js middleware.

## AI classification

AI classification is intentionally a stub in this project. The classifier
always returns `{ label: null, confidence: 0, stub: true }` — the user always
selects the material themselves.

To plug in a real model, replace the `classify()` function in
**`backend/src/features/classifier/service.ts`**. The function signature is:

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

- Never commit `.env`; keep `backend/.env.example` and
  `frontend/.env.example` current.
- Lot photos are stored as `Photo` rows in PostgreSQL and served from
  `/api/uploads/<id>` through the frontend rewrite. Max upload size is 4 MB.
  Seeded demo lots use external Wikimedia Commons image links (one per
  material) so no photo files are committed; see `docs/PHOTO_CREDITS.md`.
- Architecture decisions, the full API reference, and task progress are in
  `docs/`. Step-by-step setup is in `docs/RUNNING.md`.
- See `AGENTS.md` for the layering rules and definition of done.

## Deploy

Photos live in PostgreSQL (`Photo` rows), so the backend has no local-disk
dependency.

1. Create a Neon project. Use the **pooled** connection string as
   `DATABASE_URL` (the host usually contains `-pooler`) and the **direct**
   connection string as `DIRECT_URL` (no `-pooler`). Prisma migrations need
   `DIRECT_URL`.
2. Deploy `backend/` to a Node host (Render, Railway, Fly.io, or similar).
   Build with `npm run build`, start with `npm start`, and set
   `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `PORT`, `FRONTEND_ORIGIN`, and
   `NODE_ENV=production`. Production refuses to start without `JWT_SECRET`
   (or `AUTH_SECRET`) and sets the session cookie `Secure`.
3. Apply migrations once, then seed if you want demo accounts:

   ```bash
   cd backend
   npx prisma migrate deploy
   npm run db:seed
   ```

4. Deploy `frontend/` to Vercel or another Node host. Set `BACKEND_URL` to the
   deployed API URL **before building**, run `npm run build`, and start with
   `npm start`. The frontend server proxies `/api/*` to the API, so the browser
   only ever sees the frontend origin.

## Electron officer console

`frontend/desktop/` is a minimal Electron wrapper that opens the officer area
in a dedicated desktop window. It does not duplicate any Next.js code — it
simply loads the running web server.

**Setup** (run once, inside `frontend/desktop/`):

```bash
cd frontend/desktop
npm install
```

**Run** (the Next.js server must already be running):

```bash
# Terminal 1 — from frontend/
npm run dev          # or: npm run build && npm start

# Terminal 2 — launch the desktop app
cd frontend/desktop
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
