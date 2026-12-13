# EcoWaste

Municipal waste and recycling marketplace built as a university course project.
Users list whole lots of recyclable material; other users reserve and collect
them. Officers get a small admin area.

## Stack

Next.js 16 (App Router, TypeScript, `src/`), Tailwind CSS 4, PostgreSQL, Prisma 6,
zod, jose, bcryptjs. One app: pages, API routes and database access live here.

## Setup

Prerequisites: Node.js 22+, npm, and PostgreSQL (Docker is the quickest option).

1. Start PostgreSQL:

   ```bash
   docker run --name ecowaste-db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ecowaste -p 5432:5432 -d postgres:16-alpine
   ```

2. Create your environment file and set a real `AUTH_SECRET`:

   ```bash
   cp .env.example .env
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Apply the database schema, then seed:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

Open <http://localhost:3000>. The API health check is at
<http://localhost:3000/api/health>.

## Demo accounts

Created by `npm run db:seed`:

| Role | Email | Password |
| --- | --- | --- |
| Officer | `officer@ecowaste.test` | `Officer123!` |
| User | `user1@ecowaste.test` | `User1234!` |
| User | `user2@ecowaste.test` | `User1234!` |

Public registration creates USER accounts only; officers come from the seed.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Generate Prisma Client and build for production |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create/apply Prisma migrations |
| `npm run db:seed` | Run `prisma/seed.ts` |
| `npm run db:studio` | Open Prisma Studio |
| `npm run smoke` | End-to-end API smoke checks (server must be running) |

## Project notes

- Never commit `.env`; keep `.env.example` current.
- Lot photos are stored in `uploads/` (git-ignored).
- AI classification is intentionally a stub; the user always picks the material.
- Architecture, API registry and task progress live in `docs/`.
- See `AGENTS.md` for the layering rules and definition of done.
