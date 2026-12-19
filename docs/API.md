# API Contract — career-platform

Agree on contracts here before starting parallel backend and frontend worktrees.

## Conventions
- Base URL (dev): `http://127.0.0.1:8080/api/v1`
- Auth: <!-- e.g. Bearer JWT (Supabase Auth) -->
- Content type: `application/json`
- Error format:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Human-readable message"
  }
}
```

## Endpoints

### `GET /health`
- **Auth:** None
- **Response `200`:** `{ "status": "ok" }`
- **Purpose:** Smoke tests and uptime monitoring.

<!-- Add endpoints with method, path, auth, request schema, response codes, and examples. -->
