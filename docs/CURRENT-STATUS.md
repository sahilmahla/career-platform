# Current Status — `career-platform`

- **Last updated:** 2026-12-19
- **Stage:** Core MVP implemented end-to-end on `feature/day1-foundation` (ready for PR review & DB connection)
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed

## Completed
- **Foundation & Portability:** Pure PostgreSQL migration (`database/migrations/0001_init.sql`), `scripts/migrate.mjs`, lazy `pg` pool, single-file brand config (`src/config/brand.ts`), local + S3 storage boundary, `Dockerfile`, and `compose.yml`.
- **Auth:** Self-owned session auth (`scrypt` password hashing, SHA-256 hashed DB session tokens, HTTP-only `SameSite=Lax` cookies), register/login/logout/me, and one-click account + file deletion.
- **Jobs (`/jobs`):** Legal-first adapters (`Remotive`, `Arbeitnow`, optional `USAJOBS`), deduplication, stale-job expiry, `scripts/sync-jobs.ts`, Postgres FTS + cached live fallback.
- **ATS & Tailoring (`/` + `/tailor`):** Deterministic `det-v1` ATS match scorer, evidence-locked bullet diff engine (`sourceFactId`, `[ADD METRIC]`, zero invented numbers), provider-agnostic completion gateway with PII redaction (`src/modules/ai-gateway/`).
- **Resume Studio (`/resume`):** PDF/DOCX/TXT upload with magic-byte checks (`<= 5 MB`), live editor, 2 ATS-safe single-column templates, selectable-text print-to-PDF export.
- **Application Tracker (`/tracker`):** Full CRUD against PostgreSQL when signed in, browser-local fallback when offline/signed out, CSV export.
- **Pages & hygiene:** `/settings`, `/privacy` (draft), `/terms` (draft), `.github/workflows/ci.yml`, `.github/workflows/sync-jobs.yml.example`, `npm audit --omit=dev` clean (`0 vulnerabilities`).

## Needs founder input before public launch
1. Final product name + domain (`src/config/brand.ts` + `NEXT_PUBLIC_BRAND_NAME`).
2. Target Postgres host (`DATABASE_URL` — Neon free, Supabase free, or existing Oracle VM) + run `npm run db:migrate`.
3. Optional keys: `USAJOBS_API_KEY` + `USAJOBS_USER_AGENT`, S3/R2 storage keys, commercial no-training model API key (with hard monthly cap), Paddle/Lemon Squeezy checkout keys.
4. Legal review of `/privacy` and `/terms` before accepting paying users.
5. Approval to merge PR and deploy staging/production.
