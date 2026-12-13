# API

Base URL: same origin. All routes return JSON. Successful responses are plain
JSON objects (no envelope). Errors are `{ "error": "..." }` with an appropriate
HTTP status (400 validation, 401 unauthenticated/bad credentials, 403
forbidden/inactive account, 409 conflict).

Authentication uses the `ecowaste_session` httpOnly cookie. Unless noted,
endpoints require a signed-in user.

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
| POST | `/api/classify` | signed in | multipart `image` (JPG/PNG/WebP ≤ 5 MB) | `{ photoPath, aiLabel, aiConfidence, stub }` |
| GET | `/api/uploads/[file]` | public | — | image bytes |
| POST | `/api/lots` | signed in | `{ material, quantity, unit?, location, photoPath?, aiLabel?, aiConfidence? }` | 201 `{ lot }` |
| GET | `/api/lots` | signed in | query `material?, location?, q?, status?, sort?, page?, limit?` | `{ items, total, page, pages }` |
| GET | `/api/lots/mine` | signed in | — | `{ lots }` (newest first) |
| GET | `/api/lots/[id]` | signed in | — | `{ lot }` (detail with seller) |
| PATCH | `/api/lots/[id]` | owner, AVAILABLE | `{ quantity?, location? }` | `{ lot }` |
| DELETE | `/api/lots/[id]` | owner, AVAILABLE | — | `{ lot }` (status `REMOVED`) |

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
JPG, PNG and WebP are accepted up to 5 MB; anything else → 400. The file is
saved under `uploads/` with a random name and the classifier stub is called.
The response always has `aiLabel: null`, `aiConfidence: 0` and `stub: true` in
this project; `photoPath` is the public path `/api/uploads/<file>` to store on a
lot.

`GET /api/uploads/[file]` serves uploaded images publicly with the correct
`Content-Type` and an immutable cache header. File names are validated against
a strict pattern; missing or unsafe names → 404. Abandoned uploads are not
cleaned up automatically.

## Lots

`POST /api/lots` creates a listing. `material` is one of `PLASTIC`, `PAPER`,
`CARDBOARD`, `METAL`, `GLASS`, `OTHER`; `quantity` must be greater than 0;
`unit` defaults to `kg` (1–20 characters); `location` is required (max 120).
`photoPath` is optional but must be a path returned by `/api/classify`.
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
  "photoPath": "/api/uploads/4f1c….png",
  "aiLabel": null,
  "aiConfidence": 0,
  "status": "AVAILABLE",
  "createdAt": "2026-12-13T08:00:00.000Z",
  "updatedAt": "2026-12-13T08:00:00.000Z"
}
```

## Officer

`GET /api/officer/stats` requires `OFFICER`; a signed-in USER gets 403. It is
the first protected officer endpoint and backs the T7 dashboard.

## Health

`GET /api/health` — public liveness check used by the smoke script.

```json
{
  "status": "ok",
  "service": "ecowaste",
  "timestamp": "2026-12-13T12:00:00.000Z"
}
```
