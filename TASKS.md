# Master Execution Plan — `career-platform` (`ProofFit`)

> **Business Plan & Competitor Matrix:** [docs/BUSINESS-PLAN-2026.md](docs/BUSINESS-PLAN-2026.md)  
> **Architecture Blueprint:** [docs/SAD.md](docs/SAD.md)  
> **Pricing Benchmark:** [docs/PRICING-BENCHMARK.md](docs/PRICING-BENCHMARK.md)  
> **Deployment Guide:** [docs/DEPLOY-V01.md](docs/DEPLOY-V01.md)  
> **Status legend:** `[x]` Shipped & verified on `main` · `[~]` Partial / needs live DB or external keys · `[ ]` To do (prioritized)

**Zero-waste rule:** Do not spend money on servers, ads, or paid APIs before paying customers validate demand. Every new feature must pass the **"Could a user do this easily in 30 seconds in Claude?"** test.

---

## Completed Foundation (Shipped on `main` through PR #32)

### Infrastructure, Auth & Billing Readiness
- [x] `P1-1` Go modular monolith (`services/api`) + `--mode=api|worker|migrate` + graceful shutdown + OpenAPI v0.2.0.
- [x] `P1-2` Squashed PostgreSQL 17 schema (`0001_schema.sql` + `0002_seed_reference.sql`) — zero Supabase lock-in.
- [x] `P1-3` Argon2id auth + SHA-256 session cookies + D2C `AuthProvider` / `UpgradeModal` / live usage meters (`/settings`).
- [x] `P1-4` Free vs. Paid entitlements (`apps/web/src/modules/billing/entitlements.ts`), `/api/billing/checkout`, HMAC-verified `/api/billing/webhook` (Paddle-ready).
- [x] `P1-5` Competitor-benchmarked regional pricing (~10% below market) synced across web, Go API, SQL seed, and `docs/PRICING-BENCHMARK.md` (**US/UK/EU/CA/AU/IN/ROW**).
- [x] `P1-6` Automatic zero-dropdown region detection (`GET /api/region` geo headers + browser timezone/locale fallback).
- [x] `P1-7` v0.1 deployment kit (`vercel.json`, `deploy/Caddyfile`, `deploy/compose.prod.yml`, `scripts/backup-pg.sh`, `docs/DEPLOY-V01.md`).

### UI, Brand & UX Overhaul (PRs #29–#32)
- [x] `UI-1` Modern **Plus Jakarta Sans + JetBrains Mono** design system, animated aurora hero, frosted glass nav, crisp **Day & Deep Obsidian Night** palettes (`.resume-sheet` stays crisp white paper in Night mode).
- [x] `UI-2` Removed all user-facing `B2B` / `B2C` jargon — replaced with sliding **`Hiring | Careers`** switcher (`Hiring` default, URL-aware active sync).
- [x] `UI-3` Interactive homepage Hiring shortlist demo with animated SVG score rings, clickable verbatim quote evidence, and live Blind Mode toggle.
- [x] `UI-4` Above-the-fold two-column **Master-Detail `/jobs` workspace** with company monogram avatars, lazy full-JD hydration, **clean `{DetectedCountry} | Global` toggle**, optional `Include worldwide remote` checkbox, true page-number pagination, and client-side SWR query cache.

### Shipped Core Engines & Tools
- [x] **Job Index (`32,143` live roles · `29,398` direct employer ATS · `2,093` India):** Verified zero-key adapters across Greenhouse (84 boards), Ashby (15), SmartRecruiters (9 MNCs incl. India slices), Lever (11), plus 6 remote feeds + plug-in `AdzunaSource` adapter (`adzuna.ts`).
- [x] **Fast Snapshot Caching:** Build-time gzipped snapshot (`build-jobs-snapshot.ts` → `3.93 MB gz`, `.cache/` gitignored) cutting Vercel cold start from **19.05s → 330ms** (warm **25ms**, payload **189 KB → 28 KB**).
- [x] **ATS Resume Checker (`/` + `/ats-checker/[role]`):** PDF/DOCX/TXT upload, general + targeted JD modes, 5-pillar weighted rubric, raw parse simulator, Claim-vs-Proof audit, re-scan delta.
- [x] **Resume Studio (`/resume`):** **56 distinct ATS-safe templates** across 8 categories, A4/Letter canvas, live overflow/page guides, client-side **DOCX + vector PDF** export, Undo/Redo, multiple named versions.
- [x] **Evidence-Locked Tailorer (`/tailor`):** Fact-linked bullet diffs with `[ADD METRIC]` prompts (never invents metrics).
- [x] **Interview Prep Studio (`/interview`):** Timer, browser voice dictation, STAR evaluator, Story Bank, JSON export.
- [x] **Career Coach (`/coach`, `308` from `/roadmap` & `/skillmap`):** Configurable prompt-to-board timeline, drag-and-drop board, **181 verified HTTPS resources**, optional BYO-key / server AI endpoint.
- [x] **Application Tracker (`/tracker`):** Kanban + table CRM, weekly goal meter, Offer Comparison Calculator, CSV/JSON export & import.
- [x] **Employer Suite (`/employer/*`):** Overview dashboard, Onboarding + DNS TXT verification block, Direct Job Posting & Lifecycle Manager, Bulk Resume Shortlister (up to 200 CVs queued, Blind Mode, keyboard nav, evidence drawer, anti-spam checks, client folders, share links, PDF/CSV export), Applicant Inbox (scorecards, canned replies, GDPR purge), Company profile (`/companies/[slug]`), Admin console (`/admin`).
- [x] **SEO & Release Readiness:** 26 `/ats-checker/[role]` + 26 `/resume-screening/[role]` static SSG pages (**52 total**), dynamic `/sitemap.xml` (`66` clean HTTPS URLs, production auto-resolved), RSS feed, `JobPosting` JSON-LD strictly on direct-employer roles, `CHANGELOG.md`, opt-in daily snapshot refresh workflow (`.github/workflows/refresh-jobs-snapshot.yml`), and **16-resume golden test corpus** (`golden.test.ts`).

---

## Competitive-Advantage Gap Backlog (What We Are Missing vs. Competitors)

> **Why these matter:** Every item below is explicitly chosen to **beat a verified competitor weakness** (see [BUSINESS-PLAN-2026.md](docs/BUSINESS-PLAN-2026.md)) without wasting money.

### Track A — Hiring Teams & Agencies (Beats Manatal, Zoho, Recruiterflow, Breezy, Workable, TestGorilla, hireEZ)

- [x] **`CA-1` (P0 — Biggest Moat + Viral Loop) Shareable Client Shortlist Pack**
  - *Shipped:* `/shortlist/share` (`ClientShortlistView.tsx` + `modules/shortlist/share.ts`) with Blind toggle, verbatim evidence quotes, integrity badges, verification questions, client `Approve/Hold/Reject` feedback copy, and viral footer.
- [x] **`CA-2` (P0 — Beats Breezy Credit Packs & hireEZ `$494/mo`) Anti-AI-Spam & Keyword-Stuffing Detector**
  - *Shipped:* `modules/shortlist/integrity.ts` (+ tests): hidden zero-width Unicode chars, AI-cliché density, Claim-vs-Proof skill stuffing, batch Jaccard clone detection, `0–100` authenticity score & risk badge.
- [x] **`CA-3` (P1 — Beats TestGorilla `$215/mo` Annual Lock-In) Tailored Interview Verification Brief per Candidate**
  - *Shipped:* `buildVerificationQuestions` generates up to 5 role-specific call questions linked to exact gaps and quantitative claims inside Evidence Drawer and shared packs.
- [x] **`CA-4` (P1 — Agency Delivery Polish) Branded Printable Shortlist PDF Dossier**
  - *Shipped:* White-label Agency → Client dossier print header inside `EmployerShortlister` and `/shortlist/share`.
- [x] **`CA-5` (P1 — Agency Scale) High-Volume Batch Screening (30 → 200+ CVs)**
  - *Shipped:* Chunked upload queue (`10` CVs/chunk, up to **`200` CVs**) with live progress bar and Cancel support.
- [x] **`CA-6` (P2 — Agency Retention) Multi-Client Folders & Submission History**
  - *Shipped:* Browser-persisted Client Folders (`Open/Submitted/Interviewing/Closed`, reload in 1 click, delete).

### Track B — Job Seekers & High-Intent SEO Fallback (Beats Teal, Rezi, Jobscan, Resume Worded, Kickresume, Raw Claude)

- [x] **`CA-7` (P0 — Beats Duplicate Job SEO Risk) High-Intent Original SEO Tools & Pages**
  - *Shipped:* **`/salary-calculator`** (India FY 25–26 New vs Old CTC → In-Hand + US/UK/EU/CA/AU estimator), **`/resume-examples`** (56 ATS-safe template gallery), and expanded `roles.ts` from **14 → 26 roles** (**`52` static SSG role SEO pages** across `/ats-checker/[role]` and `/resume-screening/[role]`).
- [x] **`CA-8` (P1 — Beats Rezi `$149` & Teal `$79/qtr`) Lifetime Pass Tier (`$99` / `₹2,999`)**
  - *Shipped:* Added `lifetime` plan across `entitlements.ts`, `regions.ts` (all 7 regions), `PricingSection.tsx`, and `AuthProvider.tsx`. *Live Razorpay/Paddle keys remain tracked under `L-3`.*
- [x] **`CA-9` (P1 — Beats Resume Worded `$49/mo`) LinkedIn Profile & Headline Auditor**
  - *Shipped:* **`/linkedin-audit`** scoring headline hook, About opening, quantified impact, target-role keywords, and CTA hygiene (100% client-side, zero AI spend).
- [x] **`CA-10` (P2 — Beats Teal Chrome Ext) Evidence-Locked Cover Letter Generator + Job Clipper Bookmarklet**
  - *Shipped:* **`/cover-letter`** linking strictly to resume bullets with `[ADD DETAIL]` markers + one-click Job Clipper bookmarklet.
- [x] **`CA-11` (P2 — Ethical Fallback Monetization) Affiliate Partnerships & Gated Free-Tier Ad Slot**
  - *Shipped:* Config-gated `GrowthSlot.tsx` (disabled unless `NEXT_PUBLIC_ENABLE_FREE_SLOTS=true`, hidden for paid users, placed solely on original tool pages).

---

## Live Launch & Revenue Validation Blockers

- [ ] **`L-1` (P0 — Decision)** Finalize **brand name & custom domain** (`apps/web/src/config/brand.ts` + DNS on Cloudflare/Vercel).
- [ ] **`L-2` (P0 — Validation, $0)** Run **50 targeted agency/HR founder outreach DMs** offering 1 free pilot role via `/employer/shortlist` before spending on hosting.
- [ ] **`L-3` (P1 — Revenue)** Provision live **PostgreSQL 17** (`DATABASE_URL`), **Cloudflare R2** (`STORAGE_BACKEND=s3`), and **Paddle** (global) / **Razorpay** (India) credentials once customer #1 commits.
- [ ] **`L-4` (P1 — Optional Job Scale)** Add free-tier `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` (and optional **Jooble** adapter) when ready to expand beyond **32,143** zero-key jobs toward **100k–200k+** persisted in PostgreSQL.
- [ ] **`L-5` (P1 — Ops)** Configure daily `scripts/backup-pg.sh` → R2 + execute & log first real restore drill + privacy-friendly analytics (Cloudflare Web Analytics / Umami).
- [ ] **`L-6` (P1 — Legal)** Review `/privacy`, `/terms`, B2B DPA, and update `support@example.com` to real domain inbox.
- [~] **`L-7` (P2 — Quality)** *Done:* 16 anonymized synthetic resume golden tests (`golden.test.ts`). *Pending (optional post-launch):* binary PDF/DOCX fixtures + Poppler `pdftotext` sidecar for Go-side PDF parsing + automated 24h job URL liveness cron.
- [ ] **`L-8` (P2 — Growth)** Wire automated email job alerts (Resend/SES/Brevo free tier) + verify `SPF/DKIM/DMARC`.
- [ ] **`L-9` (P2 — Repo Hygiene)** Decide whether `sahilmahla/career-platform` should remain `PUBLIC` or move to `PRIVATE` before adding live customer branding/commercial terms.

---

## Explicitly Out of Scope (Zero Waste)
- Microservices / Kubernetes / Kafka / Elasticsearch.
- Unauthorized scraping or CAPTCHA/anti-bot bypassing of LinkedIn, Indeed, Naukri, or Glassdoor.
- Fake/duplicated job postings to inflate counters.
- AdSense/ads on thin duplicated job listings, paid user dashboards, or employer workspaces.
- Local LLMs or unredacted customer PII sent to free consumer AI APIs.
- Native mobile apps before reaching `$5k+ MRR`.
