# Current Status — `career-platform`

- **Last updated:** 2026-12-20
- **Stage:** Full B2C + B2B platform engineered, audited across **20 iterations + SkillMap + Production Hardening Wave (`W1`–`W6`)** (`docs/ITERATION-LOG.md`). Ready for live PostgreSQL 17, storage, email, and billing credentials.
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed yet (awaiting external credentials & domain decision).

## Completed
- **Core engines & API (`services/api`, `openapi.yaml` v0.4.0):**
  - Go modular monolith (`--mode=api | worker | migrate`), `pgx/v5`, Argon2id sessions, memory-bounded `auth.RateLimiter`, gzip compression (`middleware.Compress(5)`), `Cache-Control` headers, RBAC, `FOR UPDATE SKIP LOCKED` queue (`parse_score_cv`, `expire_jobs`), structured JSON `requestLogMiddleware`, strict batch caps (`30` files / `100` sync / `200` async).
  - Public endpoints: `/healthz`, `/readyz`, `/v1/pricing`, `/v1/companies/{slug}/public`, `/v1/jobs` (GIN FTS, `status='live'`), `/v1/jobs/{id}/report`, `/v1/ats/analyze`, `/v1/ats/audit` (v2 5-pillar + Claim-vs-Proof), `/v1/employer/shortlist`, `/v1/billing/webhooks/paddle`.
  - Authenticated B2B endpoints: `/v1/auth/{register,login,logout,me}`, `/v1/companies`, `/v1/companies/{id}/overview`, jobs + `PATCH /v1/companies/{id}/jobs/{jobId}` lifecycle, applicants, stage transitions, scorecards, async batches.
  - Cross-industry skill taxonomy (`internal/scoring/scoring.go`) + synthetic cross-industry fixtures (`internal/scoring/fixtures_test.go`), SSRF-safe URL & redirect-revalidated liveness checker (`internal/jobs/liveness.go` + tests), universal job source adapters (`internal/jobs`).
  - Container hardening: `mem_limit` in `compose.yml`, `HEALTHCHECK` in `Dockerfile` & `Dockerfile.api`, and single-command CI-parity runner `scripts/verify-all.sh`.
- **Web platform (`apps/web`, Editorial Utility design system):**
  - `compress: true`, security headers (`next.config.ts`), bounded `lib/rate-limit.ts` on public POST routes, `GET /api/jobs/feed.xml` (cached RSS 2.0), `JobPosting` JSON-LD on live direct `/jobs/[id]`, custom `error.tsx` / `not-found.tsx`, hardened `robots.ts`, accessible `Skip to content`, global **`Cmd+K` / `Ctrl+K` Command Palette**, and verified `390×844` mobile layouts with zero horizontal overflow.
  - **B2C Suite:** **56 ATS-safe resume templates** (`Resume Studio`), **28 static SEO role pages**, **Job Board v2**, **ATS Checker v2**, **Honest Tailorer v2 + Honest Cover Note draft**, **SkillMap (`/skillmap`, 8 role blueprints + continue CTA)**, **Interview Studio v2**, **Tracker CRM v2**, and **AccountPanel** GDPR/DPDP JSON bundle export.
  - **B2B Suite:** **`/employer` Hiring Dashboard** (KPIs, score distribution, checklist), **`/employer/onboarding` Workspace Setup** (DNS TXT, presets, RBAC matrix, retention), **Bulk Shortlister v2** (duplicate detection, score spread, Claim-vs-Proof, Copy Client Brief, attestation, blind mode, print, CSV), **Applicant Inbox**, and **PostJobForm v2**.

## Needs Your Inputs / Live Credentials Next
1. Final **brand name & domain** (`apps/web/src/config/brand.ts`).
2. Live **PostgreSQL 17 `DATABASE_URL`** to apply `database/migrations/` and run full integration tests.
3. **Cloudflare R2** bucket credentials (private CV storage).
4. **Paddle** (or Lemon Squeezy) live/sandbox webhook secret & product price IDs.
5. **Transactional email** provider (DKIM/SPF/DMARC) for verification, job alerts, and candidate emails.
6. Legal review of `/privacy`, `/terms`, and B2B DPA template; VPS deploy & first backup restore test.
