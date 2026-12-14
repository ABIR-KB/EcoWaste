# Running EcoWaste

Step-by-step guide to get both apps running from a fresh clone — development,
production build, and smoke tests.

---

## Prerequisites

| Tool | Minimum version | Check |
| --- | --- | --- |
| Node.js | 22 | `node --version` |
| npm | 10 | `npm --version` |
| PostgreSQL | 14 | local install **or** Docker (see below) |

---

## 1 — Database

The quickest option is Docker. If you already have a local PostgreSQL instance
skip to step 1b.

### 1a — PostgreSQL via Docker

```bash
docker run --name ecowaste-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ecowaste \
  -p 5432:5432 \
  -d postgres:16-alpine
```

The container starts and listens on port **5432**. To stop/start it later:

```bash
docker stop ecowaste-db
docker start ecowaste-db
```

### 1b — Existing local PostgreSQL

Create a database and a user (names are your choice):

```sql
CREATE DATABASE ecowaste;
CREATE USER ecowaste WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE ecowaste TO ecowaste;
```

Then set `DATABASE_URL` in step 2 to match.

---

## 2 — Environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Open `backend/.env` and fill in:

```dotenv
# Replace host/port/user/password to match your PostgreSQL setup.
# Docker default from step 1a:
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ecowaste?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/ecowaste?schema=public"

# Any long random string — used to sign session JWTs.
# Generate one with:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET="replace-with-a-long-random-string"

PORT=4000
FRONTEND_ORIGIN="http://localhost:3000"
NODE_ENV="development"
```

`frontend/.env` only needs the API location (the default works locally):

```dotenv
BACKEND_URL="http://localhost:4000"
```

> **Never commit `.env`** — both are in `.gitignore`. Keep the two
> `.env.example` files current.

---

## 3 — Install dependencies

Each app has its own `package.json`:

```bash
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

---

## 4 — Migrate and seed the database

```bash
cd backend
npm run db:migrate   # apply Prisma migrations
npm run db:seed      # load demo users, lots, and orders
cd ..
```

The seed creates:

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| Dana Brooks | `officer@ecowaste.test` | `Officer123!` | Officer |
| Alex Rivera | `user1@ecowaste.test` | `User1234!` | User |
| Sam Chen | `user2@ecowaste.test` | `User1234!` | User |
| Jordan Lee | `user3@ecowaste.test` | `User1234!` | User |

It also creates 15 demo lots, a completed handover order, and two pending
orders, so every page shows real data on first run. The seed is **idempotent**.

---

## 5 — Start both apps

Use two terminals:

```bash
# Terminal 1 — Express API on http://localhost:4000
cd backend
npm run dev

# Terminal 2 — Next.js on http://localhost:3000
cd frontend
npm run dev
```

Open <http://localhost:3000>. The API health check is reachable directly at
<http://localhost:4000/api/health> and through the frontend at
<http://localhost:3000/api/health>.

Next.js rewrites `/api/*` to `BACKEND_URL`, so the browser only talks to
`localhost:3000`; the httpOnly session cookie is stored for that origin.

### Production build

```bash
# API
cd backend
npm run build
npm start

# Frontend (in another terminal)
cd frontend
npm run build
npm start
```

Set `BACKEND_URL` before `npm run build` for the frontend — Next compiles the
rewrite destination into the build output.

---

## 6 — Verify with smoke tests

With the API running:

```bash
cd backend
npm run smoke
```

The script runs end-to-end API checks (auth → lots → marketplace → orders →
timelines → admin) against `http://localhost:4000` and prints `PASS` / `FAIL`
per check. It exits non-zero on the first failure.

To run against a different host:

```bash
API_URL=http://localhost:4000 npm run smoke
```

The UI can be checked by hand against the demo accounts: register, log in,
create a lot, filter the marketplace, place an order, confirm the handover,
open the lot timeline, then use the officer account for the dashboard, users,
and lots pages.

---

## Common problems

### `DATABASE_URL` connection refused

- Make sure the database container is running: `docker ps`
- Check the port in your `DATABASE_URL` matches the container's exposed port
- Try `psql "$DATABASE_URL"` to test the connection directly

### `JWT_SECRET` error in production

The API throws at startup if `JWT_SECRET` (or `AUTH_SECRET`) is missing in
production. Development still falls back to a hardcoded secret. Set a real
value before any public deployment.

### Port 3000 already in use

```bash
lsof -i :3000
cd frontend && npm run dev -- -p 3001
```

If you change the frontend port, keep `FRONTEND_ORIGIN` in `backend/.env` in
sync (only relevant for direct browser calls to the API; the rewrite itself
does not need CORS).

### `ECONNREFUSED` or 500s from `/api/*` in the frontend

- Start the API first: `cd backend && npm run dev`
- Confirm `BACKEND_URL` points at the API (`http://localhost:4000` by default)
- Check the API health endpoint directly

### Prisma Client out of date after a schema change

```bash
cd backend
npm run db:generate   # regenerate without migrating
# or
npm run db:migrate    # apply new migrations and regenerate
```

### Photo uploads not persisting

Uploaded photos are stored in PostgreSQL (`Photo`) and served from
`/api/uploads/[id]` through the frontend rewrite. If a photo 404s after a
database reset, re-upload it.

---

## Useful commands at a glance

```bash
# Frontend
cd frontend
npm run dev          # development server with hot reload (:3000)
npm run build        # production build
npm start            # production server (:3000)
npm run lint         # ESLint

# Backend
cd backend
npm run dev          # API with hot reload (:4000)
npm run build        # Prisma generate + TypeScript build
npm start            # compiled API
npm run db:migrate   # apply Prisma migrations
npm run db:seed      # seed demo data
npm run db:studio    # open Prisma Studio
npm run smoke        # end-to-end API smoke tests
```
