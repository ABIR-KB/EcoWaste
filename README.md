# EcoWaste

Municipal waste and recycling marketplace built as a university course project.
Users list whole lots of recyclable material; other users reserve and collect
them. Officers get a small admin area to monitor the platform and manage users
and lots.

## Stack

Two apps:

- **Frontend** — Next.js 16 (App Router, TypeScript, `src/`), Tailwind CSS 4,
  recharts. It renders the UI and calls the API through
  `src/lib/api-client.ts`.
- **Backend** — `backend/`, a standalone Express 5 + TypeScript REST API with
  PostgreSQL, Prisma 6, zod, jose (JWT in an httpOnly cookie), bcryptjs, and
  multer. It owns every `/api/*` route, all business rules, and the database.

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

2. Create both environment files. Locally `DIRECT_URL` can match
   `DATABASE_URL`. The backend `JWT_SECRET` and the frontend `AUTH_SECRET`
   must be the same value until the frontend is rewired in S2.

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   # edit both files: real AUTH_SECRET / JWT_SECRET, matching DB URLs
   ```

3. Install dependencies for both apps:

   ```bash
   npm install
   cd backend && npm install && cd ..
   ```

4. Apply the database schema and seed demo data (the schema now lives in
   `backend/prisma/`):

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Start the API and the frontend in two terminals:

   ```bash
   npm run api:dev      # Express API on http://localhost:4000
   npm run dev          # Next.js on http://localhost:3000
   ```

   The API health check is <http://localhost:4000/api/health>.

6. For production builds:

   ```bash
   npm run api:build && npm run build
   npm run api:start    # API on :4000
   npm start            # Next.js on :3000
   ```

> **S1 status:** the server has been extracted, but the frontend still calls
> same-origin `/api/*` paths. S2 points `api-client` at `http://localhost:4000`
> and removes the temporary layout cookie helper. Until then, use the smoke
> script (not the UI) to exercise the API.

## Deploy

Photos live in PostgreSQL (`Photo` rows), so the backend has no local-disk
dependency.

1. Create a Neon project. Use the **pooled** connection string as
   `DATABASE_URL` (the host usually contains `-pooler`) and the **direct**
   connection string as `DIRECT_URL` (no `-pooler`). Prisma migrations need
   `DIRECT_URL`.
2. Generate a long random `JWT_SECRET`. Production refuses to start without it
   (or `AUTH_SECRET`) and sets the session cookie `Secure`. Set
   `FRONTEND_ORIGIN` to the deployed frontend origin.
3. Deploy `backend/` to a Node host (Render, Railway, Fly.io, or similar).
   Build with `npm run build`, start with `npm start`, and set
   `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `PORT`, and `FRONTEND_ORIGIN`.
4. Apply migrations once, then seed if you want demo accounts:

   ```bash
   cd backend
   npx prisma migrate deploy
   npm run db:seed
   ```

5. Deploy the Next.js app to Vercel. Its build runs
   `prisma generate --schema backend/prisma/schema.prisma && next build`; point
   the frontend at the API URL in S2.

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
| `npm run dev` | Next.js frontend with hot reload (`:3000`) |
| `npm run build` | Generate Prisma Client and build the frontend |
| `npm start` | Run the production frontend |
| `npm run lint` | ESLint for the frontend |
| `npm run api:dev` | Express API with hot reload (`:4000`) |
| `npm run api:build` | Generate Prisma Client and compile the API |
| `npm run api:start` | Run the compiled API |
| `npm run db:migrate` | Create and apply Prisma migrations (delegates to `backend/`) |
| `npm run db:seed` | Seed demo users, lots, and orders (delegates to `backend/`) |
| `npm run db:generate` | Regenerate Prisma Client from the backend schema |
| `npm run db:studio` | Open Prisma Studio on the backend schema |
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

src/
  app/
    (auth)/           login, register pages (public layout)
    (user)/           marketplace, lots, my-lots, my-orders, profile (user layout)
    officer/          dashboard, users, lots (officer-only layout + sidebar)
    layout.tsx        root layout: Navbar + footer
    page.tsx          home/landing page

  features/
    auth/             login/profile components and frontend types
    lots/             marketplace, lot detail, create/edit UI
    orders/           buyer/seller order UI
    events/           Timeline component
    admin/            officer dashboard/charts/views
    classifier/       upload types for the create-lot form

  components/
    ui/               Badge, Button, Card, Input, Select, Table, Pagination, Toast
    layout/           Navbar, OfficerSidebar, PagePlaceholder

  lib/
    api-client.ts     browser fetch wrapper (will target the API in S2)
    auth.ts           temporary cookie helper for server layouts
    http.ts           ApiError shared with the layout cookie helper
    constants.ts      display labels and badge colours for all enums

docs/                 ARCHITECTURE.md, API.md, PROGRESS.md, PHOTO_CREDITS.md
```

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
