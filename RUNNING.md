# Running EcoWaste

Step-by-step guide to get the app running from a fresh clone — development
server, production build, and smoke tests.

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

## 2 — Environment file

```bash
cp .env.example .env
```

Open `.env` and fill in the two variables:

```dotenv
# Replace host/port/user/password to match your PostgreSQL setup.
# Docker default from step 1a:
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ecowaste?schema=public"

# Any long random string — used to sign session JWTs.
# Generate one with:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
AUTH_SECRET="replace-with-a-long-random-string"
```

> **Never commit `.env`** — it is in `.gitignore`.

---

## 3 — Install dependencies

```bash
npm install
```

---

## 4 — Migrate and seed the database

```bash
# Apply the Prisma schema (creates all tables)
npm run db:migrate

# Load demo users, lots, and orders
npm run db:seed
```

The seed creates:

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| Dana Brooks | `officer@ecowaste.test` | `Officer123!` | Officer |
| Alex Rivera | `user1@ecowaste.test` | `User1234!` | User |
| Sam Chen | `user2@ecowaste.test` | `User1234!` | User |
| Jordan Lee | `user3@ecowaste.test` | `User1234!` | User |

It also creates 15 demo lots, a completed handover order, and two pending
orders, so every page shows real data on first run.

The seed is **idempotent** — running it again does nothing if the data already
exists.

---

## 5 — Start the app

### Development (hot reload)

```bash
npm run dev
```

Open <http://localhost:3000>.

### Production build

```bash
npm run build   # compiles Next.js and generates Prisma Client
npm start       # starts the production server on port 3000
```

The API health check is always reachable at `/api/health`.

---

## 6 — Verify with smoke tests

With the server running in another terminal:

```bash
npm run smoke
```

The script runs ~149 end-to-end API checks (auth → lots → marketplace →
orders → timelines → admin) and prints `PASS` / `FAIL` per check. It exits
non-zero on the first failure.

To run against a different host:

```bash
SMOKE_BASE_URL=http://your-host:3000 npm run smoke
```

---

## Common problems

### `DATABASE_URL` connection refused

- Make sure the database container is running: `docker ps`
- Check the port in your `DATABASE_URL` matches the container's exposed port
- Try `psql "$DATABASE_URL"` to test the connection directly

### `AUTH_SECRET` warning in production

The app falls back to a hardcoded development secret when `AUTH_SECRET` is
unset. Set a real value before any public deployment — otherwise sessions from
different server restarts will be invalidated.

### Port 3000 already in use

```bash
# Find what's using it
lsof -i :3000

# Or start on a different port
npm run dev -- -p 3001
npm start -- -p 3001
```

### Prisma Client out of date after a schema change

```bash
npm run db:generate   # regenerates without running migrations
# or
npm run db:migrate    # applies new migrations and regenerates
```

### Photo uploads not persisting

Uploaded photos are saved to `uploads/` (git-ignored, local disk only). They
are served from `/api/uploads/[file]`. In a multi-instance deployment replace
this with object storage (S3, Cloudflare R2, etc.) and update
`src/app/api/uploads/[file]/route.ts` and `src/app/api/classify/route.ts`.

---

## Useful scripts at a glance

```bash
npm run dev          # development server with hot reload
npm run build        # production build
npm start            # production server
npm run lint         # ESLint
npm run db:migrate   # apply Prisma migrations
npm run db:seed      # seed demo data
npm run db:studio    # open Prisma Studio in the browser
npm run smoke        # end-to-end API smoke tests
```
