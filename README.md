# ProofFit — Career & Hiring Platform (Working Name)

Evidence-first two-sided career platform combining B2C candidate tools (ATS audit, 56-template Resume Studio, honest tailorer, job board, interview prep, roadmaps, CRM tracker) with B2B employer workflows (direct-apply job postings, bulk PDF/DOCX shortlisting, blind review, scorecards, and applicant inbox).

*(Working name lives in [apps/web/src/config/brand.ts](apps/web/src/config/brand.ts) for instant renaming once a domain is chosen.)*

## Architecture

100% vendor-portable, zero Supabase dependency, zero local LLMs, zero paid fallback:
- **`apps/web`** — Next.js 16 (App Router, standalone build), React, TypeScript, Tailwind CSS (Editorial Utility design system, security headers in `next.config.ts`).
- **`services/api`** — Go modular monolith (`chi`, `pgx/v5`, `slog`) with `--mode=api | worker | migrate`, Argon2id sessions, RBAC, `FOR UPDATE SKIP LOCKED` queue, `parse_score_cv` & `expire_jobs` workers, `openapi.yaml` v0.3.0.
- **`database/migrations`** — Plain PostgreSQL 17 (`0001_schema.sql`, `0002_seed_reference.sql`).

## Quick start (local)

```bash
# Web frontend (works locally with zero env vars)
cd apps/web
npm install
npm run dev
# Open http://127.0.0.1:3000

# Go API (stateless or connected to PostgreSQL 17)
go -C services/api run ./cmd/api --mode=api
```

Press **`Cmd+K` / `Ctrl+K`** anywhere in the app to jump across routes.

## Key routes

**Candidate (B2C)**
- `/` — Free 5-pillar ATS audit (General Audit & Match-to-JD modes, Claim-vs-Proof, Parse Simulator)
- `/jobs` & `/jobs/[id]` — Direct-apply + attributed partner feeds, auto-hiding category pills, freshness/quality scores, report flagging
- `/resume` — Browser-first Resume Studio (**56 ATS-safe templates**, multi-page Letter/A4 guides, client-side `.docx` & vector PDF export)
- `/tailor` — Interactive evidence-locked bullet diff with inline edits & 1-click **Send to Resume Studio**
- `/interview` — Mock Q&A deck, countdown timer, local Web Speech dictation, **STAR Story Bank**, questions-to-ask
- `/coach` — **Coach** (configurable prompt-to-board planner with balanced weekly Timeline, drag-and-drop Board, **181 curated verified resources**, Saved links, and optional free-tier/server AI; `/skillmap` and `/roadmap` 308-redirect here)
- `/tracker` — Dual **Kanban Board / Table** CRM + **Weekly Goal Meter** + **Offer Comparison Calculator** (Year-1, net-after-commute, effective hourly rate)
- `/ats-checker/[role]` — 14 role-specific static SEO guides with JSON-LD

**Employer / HR (B2B) & Ops**
- **`/employer`**, **`/employer/jobs`** & **`/employer/onboarding`** — Hiring Dashboard, Direct Job Manager (Live/Paused/Closed), and Workspace Setup (DNS TXT, presets, RBAC matrix, retention)
- `/for-employers` & `/resume-screening/[role]` — Employer overview + 14 B2B recruiter rubric SEO guides
- `/employer/shortlist` — Bulk PDF/DOCX screening, blind mode, `j`/`k`/`Enter` keyboard nav, Evidence Drawer, print report, CSV export
- `/employer/post-job` — Direct-apply posting form with knockout screening questions & live card preview
- `/employer/applicants` — Unified Applicant Inbox with stage counters, filtering, email drafts & CSV export
- `/employer/billing` & `/pricing` — Regional pricing across US, UK, EU, CA, AU, IN, and ROW
- `/companies/[slug]` — Public company profile route
- `/admin` — Guarded ops console (`DATABASE_URL` + `ADMIN_EMAILS`)

## Verification

```bash
bash scripts/verify-all.sh
```

## Documentation

- **[v0.1 Deployment Guide](docs/DEPLOY-V01.md)** — 2-minute Vercel demo + full single-VPS Docker Compose & Caddy setup
- **[Pricing Benchmark](docs/PRICING-BENCHMARK.md)** — competitor comparison anchoring B2C and B2B pricing ~10% below leading alternatives
- **[20-Iteration Audit Log](docs/ITERATION-LOG.md)** — concrete gaps found & shipped across iterations 1–20
- **[Software Architecture Document (SAD)](docs/SAD.md)** — master blueprint
- **[Master Execution Plan (TASKS.md)](TASKS.md)** — tracked checklist across Phases 0–9 & F1–F5
- [Current Status](docs/CURRENT-STATUS.md) · [Runbook](docs/RUNBOOK.md) · [B2B Strategy](docs/B2B-STRATEGY.md)
- [Business Analysis](docs/BUSINESS-ANALYSIS.md) · [Database Schema](docs/DATABASE-SCHEMA.md) · [Security](docs/SECURITY.md)
- [OpenAPI v0.5.0](services/api/openapi.yaml)
