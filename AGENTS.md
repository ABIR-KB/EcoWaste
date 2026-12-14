# EcoWaste: Agent Guide (read this first, it is short)

Municipal waste and recycling marketplace. University course project, deadline TODAY. Simple and working beats clever. Do only the task you are given.

## Start of every session
1. Read this file, then docs/PROGRESS.md, docs/ARCHITECTURE.md, docs/API.md.
2. Run `git status` and `git log --oneline -10`. Uncommitted changes mean a previous agent stopped mid-task: inspect with `git diff --stat`, then finish or revert before new work.

## Stack
Two apps in one repo:
- Frontend: Next.js (App Router, TypeScript, src/ dir), Tailwind CSS, recharts. UI only.
- Backend: backend/ — Express 5 + TypeScript, PostgreSQL + Prisma, zod, jose (JWT in httpOnly cookie), bcryptjs, multer. All /api routes, business rules, DB access, and uploads.
Follow the installed versions' current docs for setup details.

## Layering (never break)
Page/Component -> src/lib/api-client.ts -> (HTTP + session cookie) -> backend/src/routes/<f>.routes.ts -> backend/src/features/<f>/service.ts -> prisma
- Pages and components never import prisma or services.
- Express routers are thin: requireAuth/requireRole middleware, parse input with the feature's zod schema, call ONE service function, return JSON.
- All business rules and all DB access live in backend/src/features/<f>/service.ts.
- Every lot state change runs inside prisma.$transaction and calls logEvent() from features/events/service.ts.
- API route protection uses requireAuth/requireRole Express middleware. Frontend layouts still read the cookie (temporary src/lib/auth.ts) to redirect. Do NOT use Next middleware.

## Folder map (fixed names, do not invent new ones)
backend/prisma/schema.prisma     data model, single source of truth
backend/prisma/seed.ts           demo data
backend/scripts/smoke.mjs        API end-to-end check, one function per feature
backend/src/server.ts            Express setup, routers, /api/health, listen
backend/src/env.ts               loads backend/.env (no dotenv)
backend/src/routes/<feature>.routes.ts  thin Express routers under /api
backend/src/features/<feature>/  service.ts, schema.ts, types.ts (auth, lots, orders, events, admin, classifier)
backend/src/lib/                 db.ts, auth.ts, http.ts, constants.ts
backend/uploads/                 ignored placeholder; photo bytes live in PostgreSQL
src/app/(auth)/                  login, register
src/app/(user)/                  marketplace, lots/[id], lots/new, my-lots, my-orders, profile
src/app/officer/                 dashboard, users, lots (officer-only layout)
src/features/<feature>/          components/ and frontend types
src/components/ui/               shared primitives (Button, Input, Select, Badge, Card, Toast, Table, Pagination)
src/components/layout/           Navbar, OfficerSidebar
src/lib/                         api-client.ts, auth.ts (temporary layout helper), http.ts, constants.ts

## Conventions
- Errors: throw ApiError(status, message); asyncHandler + one error middleware return { "error": "..." }. Success returns plain JSON, no envelope.
- Enums only in backend/prisma/schema.prisma; import them from @prisma/client.
- Files kebab-case, React components PascalCase. Parameterised queries only (Prisma).
- No new dependency unless the task needs it; record it in PROGRESS.md.
- .env is never committed; keep both .env.example files current. backend/.env is untracked.

## Domain rules
- Roles: USER (sells and buys) and OFFICER. Public registration creates USER only; officers come from the seed.
- Lot: material (PLASTIC, PAPER, CARDBOARD, METAL, GLASS, OTHER), quantity > 0, unit (default kg), location, optional photo, status AVAILABLE | RESERVED | SOLD | REMOVED.
- Orders are for a WHOLE lot. Place order: order PENDING, lot RESERVED. Seller confirms handover: order COMPLETED, lot SOLD. Seller or buyer cancels a PENDING order: order CANCELLED, lot AVAILABLE. Only one PENDING order per lot. Seller cannot order own lot. Prevent double ordering with a conditional update (updateMany where status = AVAILABLE, check count = 1) inside the transaction.
- AI classification is NOT implemented. backend/src/features/classifier/service.ts exports classify(imagePath) returning { label: null, confidence: 0, stub: true }. The user always chooses the material. Store aiLabel (suggestion, may be null) and material (the confirmed one).
- Out of scope: payments, notifications, multi-language, mobile app, routing, ratings.

## Definition of done (every task)
1. `npx tsc --noEmit`, `npm run lint`, and `cd backend && npx tsc --noEmit` are clean.
2. New endpoints verified (curl or a section added to backend/scripts/smoke.mjs) and the UI flow clicked through.
3. docs/API.md updated for the feature; docs/ARCHITECTURE.md updated if structure changed.
4. docs/PROGRESS.md updated: task status, "Last note" (what exists, how to verify, gotchas), "Next".
5. `git add -A && git commit -m "<type>(<feature>): <summary>"`.
If your budget is running low: stop starting new work, make the app build, do steps 3-5 for what is complete, and write exactly where you stopped in "Last note".

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
