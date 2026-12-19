# Architecture — career-platform

## Context
- **Problem:** TODO
- **Users:** TODO
- **Constraints:** Zero-spend free-tier infrastructure, simple maintainable architecture, portable data.

## Components
| Component | Responsibility | Tech | Repo path |
|---|---|---|---|
| Backend / API | TODO | TODO | `apps/` |
| Frontend | TODO | TODO | `apps/` |
| Database | TODO | TODO | `database/` |
| Infrastructure | TODO | OpenTofu (when needed) | `infrastructure/` |

## Data flow
```mermaid
flowchart LR
  User["User"] --> Frontend["Frontend (Cloudflare Pages)"]
  Frontend --> API["API (Cloudflare Workers / App)"]
  API --> DB["Database (Supabase Postgres)"]
```

## Key boundaries & invariants
- Auth checks happen server-side; never trust client-supplied roles or IDs.
- Keep secrets in environment variables / GitHub Environment secrets, never in client bundles.
- Document public API contracts in `docs/API.md` before parallel frontend/backend work.
