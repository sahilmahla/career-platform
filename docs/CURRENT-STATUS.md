# Current Status — `career-platform`

- **Last updated:** 2026-12-19
- **Stage:** Day 1 complete (plus Day 4's deterministic ATS analyzer & live checker UI shipped early!)
- **Current branch / worktree:** `feature/day1-foundation` (local only; no GitHub remote yet)
- **Production status:** Not deployed

## Completed
- Phase 0 docs (`BUSINESS-ANALYSIS.md`, `ARCHITECTURE.md`, `DATABASE-SCHEMA.md`, `ROADMAP.md`, `DECISIONS.md` ADR-0001..0005, `RESOURCE-REGISTER.md`).
- **Zero lock-in portability locked in (ADR-0005):**
  - Pure standard PostgreSQL migration (`database/migrations/0001_init.sql`) — self-owned `users`, `oauth_accounts`, `sessions` (no `auth.users` lock-in).
  - Portable boundaries: `src/config/brand.ts`, `src/lib/db.ts`, `src/lib/auth.ts`, `src/lib/storage.ts` (`local` disk working + S3 slot), `src/lib/pii.ts`, `src/modules/jobs/sources/types.ts`.
  - Next.js `output: "standalone"` build ready for Cloudflare, Oracle VM, Coolify, or any Linux host.
- Working vertical slice:
  - `GET /api/health`
  - `POST /api/ats/analyze` (deterministic `det-v1` scorer, Zod-validated)
  - Interactive no-signup ATS checker on `/` (`AtsChecker.tsx`)
  - Unit tests for `pii.ts` and `ats/analyzer.ts`
- `.github/workflows/ci.yml` configured (Gitleaks + `pull-requests: read` + `web` typecheck/test/build).

## Next 3 useful tasks (Day 2 & Day 3)
1. Wire PostgreSQL driver (`pg`) + migration runner script + Better Auth / Google OAuth against `public.users` / `public.sessions`.
2. Build Day 2 Resume upload (PDF/DOCX validation, `LocalDiskStorage` + S3 adapter, text extraction, editable JSON resume with stable fact IDs).
3. Build Day 3 legal job adapters (`Remotive`, `Arbeitnow`, `USAJOBS`) with dedup hash, expiry, attribution links, and Postgres FTS search.
