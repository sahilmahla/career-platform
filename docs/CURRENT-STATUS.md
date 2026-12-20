# Current Status — `career-platform`

- **Last updated:** 2026-12-20
- **Stage:** Full B2C + B2B platform engineered and audited across **20 holistic iterations** (`docs/ITERATION-LOG.md`). Ready for live PostgreSQL 17, storage, email, and billing credentials.
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed yet (awaiting external credentials & domain decision).

## Completed
- **Core engines & API (`services/api`, `openapi.yaml` v0.3.0):**
  - Go modular monolith (`--mode=api | worker | migrate`), `pgx/v5`, Argon2id sessions, RBAC, `FOR UPDATE SKIP LOCKED` queue (`parse_score_cv`, `expire_jobs`), structured JSON `requestLogMiddleware`.
  - Public endpoints: `/healthz`, `/readyz`, `/v1/pricing`, `/v1/jobs` (GIN FTS), `/v1/jobs/{id}/report`, `/v1/ats/analyze`, `/v1/ats/audit` (v2 5-pillar + Claim-vs-Proof), `/v1/employer/shortlist`, `/v1/billing/webhooks/paddle`.
  - Authenticated B2B endpoints: `/v1/auth/{register,login,logout,me}`, `/v1/companies`, jobs, applicants, stage transitions, scorecards, async batches.
  - Cross-industry skill taxonomy (`internal/scoring/scoring.go` + 40+ non-engineering skills), SSRF-safe external fetch guard (`internal/jobs/liveness.go` + tests), universal job source adapters (`internal/jobs`), and scorer benchmark tests (`internal/scoring/corpus_test.go`).
  - Verified Next.js API SQL/RBAC parity against `0001_schema.sql` (fixed `shortlist_batches` columns, `company_members` owner insert, and `job_applicants.company_id`).
- **Web platform (`apps/web`, Editorial Utility design system):**
  - Security headers (`next.config.ts`), custom `error.tsx` / `not-found.tsx`, hardened `robots.ts`, accessible `Skip to content` landmark, global **`Cmd+K` / `Ctrl+K` Command Palette**, and verified `390×844` mobile layouts with zero horizontal overflow across all 9 audited core routes.
  - **56 ATS-safe resume templates** (`modules/resumes/templates.ts`) inside a true multi-page paginated browser-first **Resume Studio** (Undo/Redo stack, `↑`/`↓` role reorder, inline bullet hints, live page-break guides, client-side `.docx` & vector PDF export).
  - **28 static SEO role pages** (14 `/ats-checker/[role]` + 14 `/resume-screening/[role]`).
  - **Job Board v2** (Save to Tracker + 2-role side-by-side compare), **ATS Checker v2** (multi-word skills + cliché detector + Claim-vs-Proof), **Honest Tailorer v2** (accept/reject/inline edit + 1-click Send to Studio), **SkillMap (`/skillmap`)** (8 complete role blueprints — Backend, AI/LLM, Platform/DevOps, Frontend, Full-Stack, Data, Security, Product — with interactive Skill Map, Curriculum list, Topic Detail Drawer, subtopic checklists, hands-on tasks, interview checks, milestone capstones, gap overlay, study log & streaks, Markdown/JSON export/import, plus custom ATS gap plan; `/roadmap` permanently redirects here), **Interview Studio v2** (timer, local dictation, STAR Story Bank), **Tracker CRM v2** (Kanban/Table, follow-up alerts, funnel KPIs, JSON/CSV, auto-synced with Direct Apply), **Bulk Shortlister v2** (Claim-vs-Proof badges, Copy Client Brief, hiring-purpose attestation, blind mode, print report, email drafts, inbox save), **Applicant Inbox**, **PostJobForm v2** (knockouts + live preview), and **AccountPanel** GDPR/DPDP JSON bundle export.

## Needs Your Inputs / Live Credentials Next
1. Final **brand name & domain** (`apps/web/src/config/brand.ts`).
2. Live **PostgreSQL 17 `DATABASE_URL`** to apply `database/migrations/` and run full integration tests.
3. **Cloudflare R2** bucket credentials (private CV storage).
4. **Paddle** (or Lemon Squeezy) live/sandbox webhook secret & product price IDs.
5. **Transactional email** provider (DKIM/SPF/DMARC) for verification, job alerts, and candidate emails.
6. Legal review of `/privacy`, `/terms`, and B2B DPA template; VPS deploy & first backup restore test.
