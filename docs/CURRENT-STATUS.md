# Current Status — `career-platform`

- **Last updated:** 2026-12-20
- **Stage:** Portable Go API + Worker, squashed PostgreSQL 17 schema, full Editorial Utility UI/UX, and B2B/B2C SEO routes implemented. Ready for live `DATABASE_URL` & provider credentials.
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed yet (awaiting brand/domain, live PostgreSQL, R2, Paddle, and email credentials).

## Completed
- **Master Architecture (`docs/SAD.md`) & Phased Plan (`TASKS.md`)** covering B2C, B2B, regional pricing (`US/UK/EU/CA/AU/IN/ROW`), security, SEO, and deployment.
- **Squashed PostgreSQL 17 Schema (`database/migrations/`):**
  - `0001_schema.sql`: full B2C + B2B multi-tenant schema (`users`, `sessions`, `companies`, `company_members`, `jobs`, `job_applicants`, `applicant_scorecards`, `applicant_stage_history`, `shortlist_batches`, `background_jobs`, `pricing_regions`, `subscriptions`, `usage_counters`, `billing_events`, `abuse_reports`, `audit_logs`).
  - `0002_seed_reference.sql`: regional pricing tiers and normalized `skill_aliases`.
- **Portable Go Modular Monolith (`services/api`):**
  - `--mode=api|worker|migrate`, `pgx/v5`, `argon2id` + SHA-256 session auth, RBAC (`owner | recruiter | hiring_manager | viewer`), `FOR UPDATE SKIP LOCKED` background queue, `parse_score_cv` worker handler, alias-aware blind-capable scoring engine, DOCX/TXT extraction, Paddle HMAC webhook verifier, `openapi.yaml` v0.2.0.
  - Endpoints: `/healthz`, `/readyz`, `/v1/pricing`, `/v1/ats/analyze`, `/v1/employer/shortlist`, `/v1/billing/webhooks/paddle`, `/v1/auth/{register,login,logout,me}`, `/v1/companies`, `/v1/companies/{id}/{jobs,applicants,batches}`, scorecard upsert, and stage transitions.
  - Unit tests passing with `-race` (`auth`, `billing`, `httpapi`, `resumes`, `scoring`, `storage`).
- **Editorial Utility Web App (`apps/web`):**
  - Full design system rebuild (`#FAFAF8` paper, `#163A2E` forest ink, `#E2E1DC` `1px` hairlines, `Instrument Serif` + `IBM Plex Sans` + `IBM Plex Mono`, `tabular-nums`) across **every** route and component (zero legacy `teal-`/`slate-`/`rounded-2xl`/`Sparkles`/glow classes left).
  - B2C: `/`, `/ats-checker/[role]` (8 guides), `/jobs`, `/jobs/[id]`, `/resume` (3 templates + DOCX/PDF export), `/tailor`, `/interview`, `/roadmap`, `/tracker`, `/settings`, `/pricing`, `/privacy`, `/terms`.
  - B2B & Ops: `/for-employers`, `/resume-screening/[role]` (8 B2B SEO guides), `/companies/[slug]`, `/employer/shortlist` (keyboard nav, blind toggle, slide-over Evidence Drawer, CSV export), `/employer/post-job`, `/employer/applicants`, `/employer/billing`, `/admin` (guarded ops console).

## Needs Your Inputs / Live Credentials Next
1. Final **brand name & domain** (`apps/web/src/config/brand.ts`).
2. Live **PostgreSQL 17 `DATABASE_URL`** to run `--mode=migrate` and end-to-end integration tests.
3. **Cloudflare R2** bucket credentials (S3-compatible private storage for uploaded CVs).
4. **Paddle** (or Lemon Squeezy) live/sandbox webhook secret & product price IDs.
5. **Transactional email** provider (DKIM/SPF/DMARC) for verification, alerts, and candidate emails.
6. Legal review of `/privacy`, `/terms`, and B2B DPA template.

## Next 3 Useful Tasks
1. Boot PostgreSQL 17 via `compose.yml` (or staging DB), run `go -C services/api run ./cmd/api --mode=migrate`, and verify signup → post job → direct apply → bulk async shortlist → scorecard end-to-end.
2. Wire `apps/web` API routes to proxy live requests to `services/api` and enable Cloudflare R2 signed uploads.
3. Complete Paddle sandbox checkout/webhook flow, email verification, and first encrypted `pg_dump` restore drill.
