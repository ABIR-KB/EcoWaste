# API

Base URL: `http://localhost:4000` (the standalone Express API in `backend/`).
The Next.js frontend in `frontend/` runs on `http://localhost:3000` and calls
`/api/*` on its own origin; `frontend/next.config.ts` rewrites those paths to
`${BACKEND_URL}/api/*` (default `http://localhost:4000`). The browser therefore
never calls the API cross-origin, and the `ecowaste_session` httpOnly cookie is
stored for the frontend origin. For direct API calls the API sends
`Access-Control-Allow-Origin: http://localhost:3000` from `FRONTEND_ORIGIN` and
allows credentials.

All routes return JSON. Successful responses are plain JSON objects (no
envelope). Errors are `{ "error": "..." }` with an appropriate HTTP status
(400 validation, 401 unauthenticated/bad credentials, 403 forbidden/inactive
account, 409 conflict).

Authentication uses the `ecowaste_session` httpOnly cookie. Unless noted,
endpoints require a signed-in user. The cookie is `SameSite=Lax`, valid for one
day, and `Secure` when `NODE_ENV=production`.

## Endpoints

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | public | — | `{ status, service, timestamp }` |
| POST | `/api/auth/register` | public | `{ name, email, password }` | 201 `{ user }` (always `role: "USER"`) |
| POST | `/api/auth/login` | public | `{ email, password }` | `{ user }` + sets session cookie |
| POST | `/api/auth/logout` | public | — | `{ ok: true }` + clears session cookie |
| GET | `/api/me` | signed in | — | `{ user }` |
| PATCH | `/api/me` | signed in | `{ name?, currentPassword?, newPassword? }` | `{ user }` |
| GET | `/api/officer/stats` | OFFICER | — | `{ users, activeUsers, lots, availableLots, orders, pendingOrders }` |
| POST | `/api/classify` | signed in | multipart `image` (JPG/PNG/WebP ≤ 4 MB) | `{ photoPath, aiLabel, aiConfidence, stub }` |
| GET | `/api/uploads/[id]` | public | — | image bytes |
| POST | `/api/lots` | signed in | `{ material, quantity, unit?, location, photoPath?, aiLabel?, aiConfidence? }` | 201 `{ lot }` |
| GET | `/api/lots` | signed in | query `material?, location?, q?, status?, sort?, page?, limit?` | `{ items, total, page, pages }` |
| GET | `/api/lots/mine` | signed in | — | `{ lots }` (newest first) |
| GET | `/api/lots/[id]` | signed in | — | `{ lot }` (detail with seller) |
| PATCH | `/api/lots/[id]` | owner, AVAILABLE | `{ quantity?, location? }` | `{ lot }` |
| DELETE | `/api/lots/[id]` | owner, AVAILABLE | — | `{ lot }` (status `REMOVED`) |
| POST | `/api/orders` | signed in, not the seller | `{ lotId }` | 201 `{ order }` (PENDING, lot `RESERVED`) |
| GET | `/api/orders/mine` | signed in | query `as=buyer\|seller` (default `buyer`) | `{ orders }` |
| PATCH | `/api/orders/[id]/confirm-handover` | lot seller, PENDING | — | `{ order }` (COMPLETED, lot `SOLD`) |
| PATCH | `/api/orders/[id]/cancel` | buyer or seller, PENDING | — | `{ order }` (CANCELLED, lot `AVAILABLE`) |
| GET | `/api/lots/[id]/timeline` | signed in | — | `{ events }` (chronological) |
| GET | `/api/admin/stats` | OFFICER | — | expanded stats with chart data |
| GET | `/api/admin/users` | OFFICER | query `q?, page?, limit?` | `{ items, total, page, pages }` |
| PATCH | `/api/admin/users/[id]` | OFFICER | `{ isActive }` | `{ user }` |
| GET | `/api/admin/lots` | OFFICER | query `material?, status?, q?, page?, limit?` | `{ items, total, page, pages }` |
| PATCH | `/api/admin/lots/[id]/remove` | OFFICER | — | `{ lot }` (status `REMOVED`) |

`user` is always the public shape `{ id, name, email, role }`; password hashes
are never returned.

## Auth

`POST /api/auth/register` creates a standard USER account. `role` is ignored if
sent; officers only come from the seed. Password must be 8–72 characters.
Duplicate email → 409. Registration does not sign the user in.

`POST /api/auth/login` verifies the password, rejects inactive accounts with
403, and sets `ecowaste_session` (HttpOnly, SameSite=Lax, Path=/, `Max-Age=86400`
— one day). Bad credentials → 401 with the same message for unknown email and
wrong password.

```json
{
  "user": { "id": 2, "name": "Alex Rivera", "email": "user1@ecowaste.test", "role": "USER" }
}
```

`POST /api/auth/logout` expires the cookie (`Max-Age=0`).

## Profile

`GET /api/me` returns the signed-in user. `PATCH /api/me` updates the name
and/or password. A password change requires both `currentPassword` and
`newPassword`; a wrong current password → 400. Email and role are immutable
here.

## Classifier and uploads

`POST /api/classify` accepts `multipart/form-data` with one `image` field.
JPG, PNG and WebP are accepted up to 4 MB; anything else → 400. Multer caps the
raw request body at 5 MB before the service applies the 4 MB user-facing check.
The bytes are stored in a `Photo` row and the classifier stub is called. The
response always has `aiLabel: null`, `aiConfidence: 0` and `stub: true` in this
project; `photoPath` is the public path `/api/uploads/<id>` to store on a lot.

`GET /api/uploads/[id]` serves the image bytes from the database with the
stored `Content-Type` and
`Cache-Control: public, max-age=31536000, immutable`. Missing or unsafe ids →
404. Abandoned photos are not cleaned up automatically.

## Lots

`POST /api/lots` creates a listing. `material` is one of `PLASTIC`, `PAPER`,
`CARDBOARD`, `METAL`, `GLASS`, `OTHER`; `quantity` must be greater than 0;
`unit` defaults to `kg` (1–20 characters); `location` is required (max 120).
`photoPath` is optional. It must be a path returned by `/api/classify`
(`/api/uploads/<id>`) or an `https://` image URL (max 500 characters), which
the seed uses for material-specific Wikimedia Commons demo photos.
`aiLabel`/`aiConfidence` are the optional suggestion.

The lot and its history are written in one transaction:

- `LOT_CREATED` always.
- `LABEL_SET_MANUALLY` when `aiLabel` is null.
- `LABEL_CONFIRMED` when `aiLabel` equals `material`.
- `LABEL_CORRECTED` when `aiLabel` differs from `material`.

`GET /api/lots/mine` returns the signed-in seller's lots, newest first, in every
status (including `REMOVED`).

### Marketplace listing

`GET /api/lots` is the signed-in marketplace feed. It returns `AVAILABLE` lots
by default; pass `status` to list another status. Filters:

- `material` — exact enum match.
- `location` — case-insensitive substring match, e.g. `?location=riverside`.
- `q` — free text over `location` only, same case-insensitive substring match.
  `q` and `location` may be combined (both must match).
- `sort` — `newest` (default, newest first) or `quantity` (largest quantity
  first, then newest).
- `page` — 1-based, default `1`; `limit` — default `12`, maximum `50`.

Invalid or out-of-range values → 400. Empty query values are treated as absent.
The response is one page plus the total count and page count (`pages` is at least
1 even when nothing matches):

```json
{
  "items": [
    {
      "id": 12,
      "material": "PAPER",
      "quantity": 55.5,
      "unit": "kg",
      "location": "University recycling room",
      "photoPath": null,
      "status": "AVAILABLE",
      "createdAt": "2026-12-13T08:00:00.000Z",
      "sellerName": "Alex Rivera"
    }
  ],
  "total": 13,
  "page": 1,
  "pages": 2
}
```

List items expose the seller's name only; the seller's email and id are not
included.

`GET /api/lots/[id]` returns `{ lot }` for any status. Detail adds `sellerId`,
`aiLabel`, `aiConfidence` and `updatedAt` to the list fields, still with
`sellerName` and no email. A missing id → 404. The static `/api/lots/mine` route
takes precedence over `[id]` and keeps returning the current user's lots.

`PATCH /api/lots/[id]` edits `quantity` and/or `location`. `DELETE
/api/lots/[id]` sets the status to `REMOVED`; lots are never hard-deleted. Both
require the owner and an `AVAILABLE` lot: another seller → 403, a missing lot →
404, a non-available lot → 409. Successful changes log `LOT_UPDATED` or
`LOT_REMOVED` in the same transaction.

`lot` objects look like:

```json
{
  "id": 12,
  "material": "PAPER",
  "quantity": 25,
  "unit": "kg",
  "location": "Greenfield community yard",
  "photoPath": "/api/uploads/clh0exampleid",
  "aiLabel": null,
  "aiConfidence": 0,
  "status": "AVAILABLE",
  "createdAt": "2026-12-13T08:00:00.000Z",
  "updatedAt": "2026-12-13T08:00:00.000Z"
}
```

## Orders

Orders are always for a whole lot. Only one order can reserve a lot at a time.

`POST /api/orders` takes `{ "lotId": 12 }`. The lot must exist and be
`AVAILABLE`; the buyer cannot be the seller. In one transaction the service:

1. conditionally updates the lot from `AVAILABLE` to `RESERVED` with
   `updateMany` and requires `count === 1`,
2. creates the order with status `PENDING`,
3. logs `ORDER_PLACED` with the note `Order placed by <buyer name>.`

A missing lot → 404, ordering your own lot → 403, and a lot that is already
reserved/sold/removed → 409. The conditional update is the double-order guard:
if two buyers race, only one update returns `count === 1`; the other request
gets 409. Response status is 201.

`PATCH /api/orders/[id]/confirm-handover` is seller-only and only for a
`PENDING` order. It sets `COMPLETED`, records `completedAt`, changes the lot
from `RESERVED` to `SOLD`, and logs `HANDOVER_CONFIRMED` with the note
`Handover confirmed by <seller name>.` A non-seller → 403; a non-pending order
or a lot that is not reserved → 409; a missing order → 404.

`PATCH /api/orders/[id]/cancel` is allowed for the buyer or the lot's seller
and only while the order is `PENDING`. It sets `CANCELLED`, restores the lot to
`AVAILABLE`, and logs `ORDER_CANCELLED` with the note
`Order cancelled by <actor name>.` Anyone else → 403; a non-pending order → 409;
a missing order → 404.

`GET /api/orders/mine?as=buyer` lists orders the signed-in user placed;
`as=seller` lists orders for lots they sell. Both are newest first. The default
is `buyer`; any other value → 400. Each order includes a lot summary and the
name of the other party only (seller name for buyers, buyer name for sellers);
emails are never included.

```json
{
  "orders": [
    {
      "id": 5,
      "status": "PENDING",
      "createdAt": "2026-12-13T09:00:00.000Z",
      "completedAt": null,
      "otherPartyName": "Alex Rivera",
      "lot": {
        "id": 12,
        "material": "PAPER",
        "quantity": 55.5,
        "unit": "kg",
        "location": "University recycling room",
        "photoPath": null,
        "status": "RESERVED"
      }
    }
  ]
}
```

`POST /api/orders`, confirm and cancel all return `{ order }` in the same shape,
with the caller's `otherPartyName`.

## Admin (officer-only)

All `/api/admin/*` routes require `OFFICER`; a signed-in USER gets 403, no
cookie gets 401.

`GET /api/admin/stats` returns the full platform overview:

```json
{
  "users": 3, "activeUsers": 3, "lots": 15, "availableLots": 11,
  "orders": 2, "pendingOrders": 0,
  "kgByMaterial": [{ "material": "Paper", "kg": 104.5 }, ...],
  "lotsByMaterial": [{ "material": "Paper", "count": 3 }, ...],
  "lotsByStatus": [{ "status": "AVAILABLE", "count": 11 }, ...],
  "ordersByStatus": [{ "status": "COMPLETED", "count": 1 }, ...],
  "lotsPerDay": [{ "date": "2026-11-30", "count": 0 }, ...]
}
```

`lotsPerDay` always has exactly 14 entries (zero-filled).

`GET /api/admin/users` returns a paginated list of all users. Each item has
`{ id, name, email, role, isActive, createdAt, lotCount }`. Emails are included
here (officer-only). `q` searches name and email (case-insensitive). Default
`limit` is 20; maximum 100.

`PATCH /api/admin/users/[id]` takes `{ "isActive": true|false }`. An officer
cannot deactivate themselves (403) or other officers (403). Missing user → 404;
invalid id → 400.

`GET /api/admin/lots` returns all lots across all statuses. Each item has
`{ id, material, quantity, unit, location, status, sellerName, createdAt }`.
Filters: `material`, `status`, `q` (location contains). Default `limit` 20,
maximum 100.

`PATCH /api/admin/lots/[id]/remove` sets the lot status to `REMOVED` and logs
`LOT_REMOVED` with the officer as actor. Rejects SOLD lots (409) and
already-removed lots (409). Missing lot → 404; invalid id → 400.

## Officer (legacy)

`GET /api/officer/stats` is the original officer stats endpoint and returns a
short 6-field summary `{ users, activeUsers, lots, availableLots, orders, pendingOrders }`.
It is preserved for compatibility; prefer `/api/admin/stats` which returns the
full shape including chart data.

## Timeline

`GET /api/lots/[id]/timeline` requires a signed-in user. It returns all events
for the lot in chronological order (`createdAt asc, id asc`). A non-numeric id
→ 400; a missing lot → 404.

Each event is:

```json
{
  "id": 1,
  "type": "LOT_CREATED",
  "note": "Listed 17 kg of Paper at Market Street.",
  "actorName": "Alex Rivera",
  "createdAt": "2026-12-13T09:00:00.000Z"
}
```

Actor email and id are never returned. Events are append-only — there are no
update or delete endpoints.

Event types and when they appear:

| Type | Trigger |
| --- | --- |
| `LOT_CREATED` | Lot created |
| `LABEL_SET_MANUALLY` | Lot created with no AI suggestion |
| `LABEL_CONFIRMED` | Lot created; AI suggestion accepted |
| `LABEL_CORRECTED` | Lot created; AI suggestion overridden |
| `LOT_UPDATED` | Quantity or location edited |
| `LOT_REMOVED` | Lot removed by seller |
| `ORDER_PLACED` | Order created by buyer |
| `HANDOVER_CONFIRMED` | Handover confirmed by seller |
| `ORDER_CANCELLED` | Order cancelled by buyer or seller |

```json
{
  "events": [
    {
      "id": 1,
      "type": "LOT_CREATED",
      "note": "Listed 17 kg of Paper at Market Street.",
      "actorName": "Alex Rivera",
      "createdAt": "2026-12-13T09:00:00.000Z"
    }
  ]
}
```

## Health

`GET /api/health` — public liveness check used by the smoke script.

```json
{
  "status": "ok",
  "service": "ecowaste",
  "timestamp": "2026-12-13T12:00:00.000Z"
}
```
