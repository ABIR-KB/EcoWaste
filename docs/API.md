# API

Base URL: same origin. All routes return JSON. Successful responses are plain
JSON objects (no envelope). Errors are `{ "error": "..." }` with an appropriate
HTTP status.

Authentication uses the `ecowaste_session` httpOnly cookie. Unless noted,
endpoints require a signed-in user.

## Endpoints

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |

Add one row per endpoint as it ships.

## Health

`GET /api/health` — public liveness check used by the smoke script.

```json
{
  "status": "ok",
  "service": "ecowaste",
  "timestamp": "2026-12-13T12:00:00.000Z"
}
```
