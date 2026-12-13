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
