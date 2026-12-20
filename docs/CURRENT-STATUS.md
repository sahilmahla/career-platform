# Current Status — `career-platform`

- **Last updated:** 2026-12-21
- **Stage:** Demo-ready B2C + B2B platform with **Coach (configurable + 181 curated verified resources)**, **D2C Auth & Free/Paid Entitlements**, **Automatic Region Detection**, **Day/Night Mode**, and **~10%-below-competitor regional pricing** (`docs/PRICING-BENCHMARK.md`). Ready to host as a live demo; attach PostgreSQL 17, storage, email, and billing credentials for full production mode.
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed yet (awaiting external credentials & domain decision).

## Completed
- **Core engines & API (`services/api`, `openapi.yaml` v0.5.0):**
  - Go modular monolith (`--mode=api | worker | migrate`), `pgx/v5`, Argon2id sessions, memory-bounded `auth.RateLimiter`, gzip compression (`middleware.Compress(5)`), `Cache-Control` headers, RBAC, `FOR UPDATE SKIP LOCKED` queue (`parse_score_cv`, `expire_jobs`, `retention_cleanup`), structured JSON `requestLogMiddleware`, strict batch caps (`30` files / `100` sync / `200` async).
  - Public endpoints: `/healthz`, `/readyz`, `/v1/pricing`, `/v1/companies/{slug}/public`, `/v1/jobs` (GIN FTS, `status='live'`), `/v1/jobs/{id}/report`, `/v1/ats/analyze`, `/v1/ats/audit` (v2 5-pillar + Claim-vs-Proof), `/v1/tailor` (evidence-locked), `/v1/employer/shortlist`, `/v1/billing/webhooks/paddle`.
  - Authenticated B2B endpoints: `/v1/auth/{register,login,logout,me}`, `/v1/companies`, `/v1/companies/{id}/overview`, `/v1/companies/{id}/audit-logs`, jobs + `PATCH /v1/companies/{id}/jobs/{jobId}` lifecycle, applicants, stage transitions, scorecards, async batches.
  - Opt-in **Greenhouse / Lever / Ashby** public ATS JSON board adapters (`internal/jobs/ats_sync.go`), SSRF-safe `CheckJobURLAlive` (`internal/jobs/liveness.go`), cross-industry skill taxonomy + synthetic fixtures (`internal/scoring/fixtures_test.go`), and evidence-locked `internal/tailoring`.
  - Container hardening: `mem_limit` in `compose.yml`, `HEALTHCHECK` in `Dockerfile` & `Dockerfile.api`, and single-command CI-parity runner `scripts/verify-all.sh`.
- **Web platform (`apps/web`, Editorial Utility Day/Night design system — 75 static pages):**
  - Full **Day & Night mode** (`ThemeProvider` + zero-flash boot script + Navbar toggle + `/settings` Day/Night/System selector; `.resume-sheet` stays authentic white paper in both themes).
  - **Automatic region detection** (`GET /api/region` via CDN/proxy geo headers + `Accept-Language`, with browser timezone/`navigator.languages` fallback — zero manual dropdown).
  - **D2C Auth & Free/Paid Entitlements** (`AuthProvider`, modal Sign in/Create account, `UpgradeModal`, `/api/billing/checkout`, HMAC-verified `/api/billing/webhook`, live usage meters on `/settings`, feature gates across Coach, ATS Checker, Resume Studio, Tailor, Interview, and Tracker). Runs in clearly-labeled local preview mode until `DATABASE_URL` is set.
  - **Competitive regional pricing** (`docs/PRICING-BENCHMARK.md`) anchored ~10% below closest market competitors (Teal+, Rezi, Jobscan, Resume Worded, Remotive, We Work Remotely, Breezy HR, Workable) and synced across TS, Go API, and PostgreSQL seed.
  - `compress: true`, security headers, bounded `lib/rate-limit.ts` on public POST routes, `GET /api/jobs/feed.xml` (cached RSS 2.0), `JobPosting` JSON-LD on live direct `/jobs/[id]`, custom `error.tsx` / `not-found.tsx`, hardened `robots.ts`, accessible `Skip to content`, and global **`Cmd+K` / `Ctrl+K` Command Palette**.
  - **B2C Suite:** **56 ATS-safe resume templates** (`Resume Studio`), **28 static SEO role pages**, **Job Board v2 + JobAlertsManager**, **ATS Checker v2**, **Honest Tailorer v2 + Honest Cover Note draft**, **Coach (`/coach`, configurable weekly timeline + drag-and-drop board + 181 curated verified resources + saved links + optional BYO/server AI; `/skillmap` & `/roadmap` 308-redirect here)**, **Interview Studio v2**, **Tracker CRM v2 + Weekly Goal Meter + Offer Comparison Calculator**, and **AccountPanel** GDPR/DPDP JSON bundle export.
  - **B2B Suite:** **`/employer` Hiring Dashboard**, **`/employer/jobs` Direct Job Manager** (Live/Paused/Closed), **`/employer/onboarding` Workspace Setup**, **Bulk Shortlister v2** (duplicate detection, score spread, Claim-vs-Proof, Copy Client Brief, attestation, blind mode, print, CSV), **Applicant Inbox v2** (bulk ops, scorecard drawer, email templates, GDPR retention purge), and **PostJobForm v2**.

## Needs Your Inputs / Live Credentials Next
1. Final **brand name & domain** (`apps/web/src/config/brand.ts`).
2. Live **PostgreSQL 17 `DATABASE_URL`** to apply `database/migrations/` and run full integration tests.
3. **Cloudflare R2** bucket credentials (private CV storage).
4. **Paddle** (or Lemon Squeezy) live/sandbox webhook secret & product price IDs.
5. **Transactional email** provider (DKIM/SPF/DMARC) for verification, job alerts, and candidate emails.
6. Legal review of `/privacy`, `/terms`, and B2B DPA template; VPS deploy & first backup restore test.
